/**
 * Paying by card, over real HTTP and with a real database: an order waits for the money, is paid once and never
 * twice, and a message from a stranger changes nothing. A stand-in plays the card company (standInCompany.ts), so no
 * card, no key and no money is real. It starts an API of its own, because no real server knows the stand-in.
 * Works in its own temporary stores. No email leaves this computer.
 *
 *   pnpm --filter @shoppilot/api run verify card-door
 */
import type { AddressInfo } from "node:net";
import type { Types } from "mongoose";
import nodemailer from "nodemailer";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AuditLogModel } from "../models/auditLog.model.js";
import { CategoryModel } from "../models/category.model.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentAccountModel } from "../models/paymentAccount.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { PayPageModel } from "../models/payPage.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { addCompany } from "../services/paymentCompanies.js";
import { createPaymentOfOrder } from "../services/payment.service.js";
import { defaultSettings } from "../services/settings.service.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";
import { standInCompany } from "./standInCompany.js";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Mail = { to: string; text: string };
const mails: Mail[] = [];
// Instead of a mail server: what would be sent is only read here.
nodemailer.createTransport = (() => ({ sendMail: async (mail: Mail) => void mails.push(mail) })) as unknown as typeof nodemailer.createTransport;
env.smtpHost = "nowhere";
env.smtpPort = 1;

const standIn = standInCompany();
addCompany(standIn.company);
const phone = "(212) 555-0123";

/** Emails leave by themselves, a moment after the answer. */
const until = async (isSo: () => boolean) => {
  for (let wait = 0; wait < 50 && !isSo(); wait += 1) await new Promise((resolve) => setTimeout(resolve, 100));
};

type Company = { id: string; isOn: boolean; isTest: boolean; isConnected: boolean; keys: Array<{ ending: string }>; messagesTo: string };
type Answer = {
  companies: Company[];
  guestToken: string;
  order: { _id: string; paymentStatus: string; status: string; waitsForCard?: boolean; totalAmount: number };
  payAt?: string;
  address: string;
  isPaid: boolean;
  toPay: number;
};

const openStore = async (name: string, stamp: number) => {
  const store = await StoreModel.create({ name: `Verify ${name}`, slug: `verify-card-${name}-${stamp}`, status: "active" });
  const inStore = <T>(work: () => Promise<T>) => tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, work);
  const person = (tier: "owner" | "manager") =>
    inStore(async () => {
      const user = await UserModel.create({ name: tier, email: `verify-card-${name}-${tier}-${stamp}@example.invalid`, password: `Card-${stamp}`, role: "store_admin", staffTier: tier, storeId: store._id });
      return { id: user.id as string, token: signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id }) };
    });
  return { store, inStore, owner: await person("owner"), manager: await person("manager") };
};

const run = async () => {
  await connectDatabase();
  // The rules that make "once" true live in the database, so they have to be there before anybody pays.
  await Promise.all([PayPageModel.init(), PaymentTransactionModel.init(), PaymentAccountModel.init()]);
  const stamp = Date.now();
  const keys = { secret: `key_live_${stamp}aaaa1234`, messages: `msg_${stamp}aaaa5678` };
  const theirKeys = { secret: `key_live_${stamp}bbbb1234`, messages: `msg_${stamp}bbbb5678` };
  const server = createApp().listen(0);
  const api = `http://localhost:${(server.address() as AddressInfo).port}`;
  const shop = await openStore("shop", stamp);
  const other = await openStore("other", stamp);
  const { store, inStore, owner, manager } = shop;

  try {
    let visitor = 0;
    const send = async (method: string, path: string, body?: unknown, token = "", slug = store.slug) => {
      visitor += 1;
      const response = await fetch(`${api}/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", "x-store-slug": slug, "x-forwarded-for": `10.14.1.${(visitor % 250) + 1}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const answer = (await response.json()) as { message?: string; data?: Answer };
      return { status: response.status, message: answer.message ?? "", data: answer.data as Answer };
    };
    /** As the company writes to us: no name of a shop, no sign-in, only the address and the signature. */
    const write = async ({ body, headers }: { body: string; headers: Record<string, string> }, to = store.id as string) => (await fetch(`${api}/api/card-payments/messages/stand-in/${to}`, { method: "POST", headers, body })).status;

    // --- 1. The keys ---
    const product = await inStore(async () => {
      // Not ".invalid": to those nothing is ever sent, not even to the stand-in for the mail server.
      const shopEmail = `shop-${stamp}@owner.local`;
      await SettingsModel.create({ ...(defaultSettings as object), storeName: "Verify Card", currency: "USD", currencySymbol: "$", country: "United States", timezone: "America/New_York", storeEmail: shopEmail, supportEmail: shopEmail, deliveryFee: 5 });
      const category = await CategoryModel.create({ name: "Scarves", slug: `scarves-${stamp}`, createdBy: owner.id, updatedBy: owner.id });
      return ProductModel.create({ name: "Silk scarf", slug: `silk-scarf-${stamp}`, category: category._id, description: "Soft silk.", price: 40, stock: 50, sku: `SILK-${stamp}`, createdBy: owner.id, updatedBy: owner.id });
    });
    const stock = async () => (await inStore(async () => ProductModel.findById(product._id).select("stock").lean()))!.stock;
    const person = { customerName: "Sam Carter", customerEmail: `sam-${stamp}@shopper.local`, customerPhone: phone, shippingAddress: "12 Main Street", city: "Brooklyn", region: "New York", postcode: "11201" };
    const orderByCard = async () => {
      const { guestToken } = (await send("POST", "/cart", { product: product._id, quantity: 1 })).data;
      return send("POST", "/checkout", { ...person, paymentMethod: "card" }, guestToken);
    };

    const early = await orderByCard();
    same([early.status, early.message], [400, "Selected payment method is not available"], "nobody can order with a card while the shop has no card company");
    same([(await send("GET", "/card-payments/companies")).status, (await send("GET", "/card-payments/companies", undefined, manager.token)).status, (await send("PUT", "/card-payments/companies/stand-in", { keys }, manager.token)).status], [401, 403, 403], "only the owner sees and changes where the money goes");
    const typo = await send("PUT", "/card-payments/companies/stand-in", { keys: { ...keys, secret: keys.messages } }, owner.token);
    same([typo.status, typo.message.includes(keys.messages)], [400, false], "a key in the wrong field is refused, and not repeated in the answer");
    const saved = await send("PUT", "/card-payments/companies/stand-in", { keys }, owner.token);
    same(saved.data.companies.map(({ isConnected, isOn, isTest, keys: shown }) => [isConnected, isOn, isTest, shown.map(({ ending }) => ending)]), [[true, false, false, ["1234", "5678"]]], "the owner saves the keys, and sees only how they end");
    same((await orderByCard()).status, 400, "the card is not offered before the owner switches it on");
    same((await send("PATCH", "/card-payments/companies/stand-in", { isOn: true }, owner.token)).data.companies[0]!.isOn, true, "then it is on");
    await send("PUT", "/card-payments/companies/stand-in", { keys: theirKeys }, other.owner.token, other.store.slug);

    const everything = JSON.stringify(await Promise.all([PaymentAccountModel.collection.find({}).toArray(), AuditLogModel.collection.find({ storeId: store._id }).toArray(), SettingsModel.collection.find({ storeId: store._id }).toArray(), NotificationModel.collection.find({ storeId: store._id }).toArray()]));
    same([...Object.values(keys), ...Object.values(theirKeys)].filter((key) => everything.includes(key)), [], "no key can be read in the database or in the log");
    same((await AuditLogModel.find({ storeId: store._id, action: "store.card_account_changed" }).sort({ createdAt: 1 }).lean()).map(({ metadata }) => (metadata as { what: string }).what), ["keys saved", "switched on"], "the log says who saved and who switched");

    // --- 2. The order waits ---
    const numberOf = (id: string) => `ORD-${id.slice(-6).toUpperCase()}`;
    const proof = (id: string) => ({ orderNumber: numberOf(id), phone });
    const books = async (id: string) =>
      inStore(async () => {
        const [order, payments] = await Promise.all([OrderModel.findById(id).lean(), PaymentTransactionModel.find({ orderId: id }).lean()]);
        return [order!.paymentStatus, order!.paidSoFar, payments.map(({ amount, paymentMethod, paymentStatus }) => `${amount} ${paymentMethod} ${paymentStatus}`)];
      });
    const notices = () => inStore(async () => (await NotificationModel.find({}).sort({ createdAt: 1 }).lean()).map(({ title }) => title));
    const buy = async () => {
      const { status, message, data } = await orderByCard();
      if (status !== 201 || !data.payAt) throw new Error(`FAILED: an order by card answered ${status}: ${message}`);
      return { id: data.order._id, total: data.order.totalAmount, page: data.payAt };
    };

    const before = await stock();
    const first = await buy();
    same([await books(first.id), await stock(), await notices(), mails], [["unpaid", 0, []], before - 1, [], []], "the order is there and its piece is kept, but nobody gets an email before the money came");
    const early2 = await send("PATCH", `/orders/${first.id}/status`, { status: "confirmed" }, owner.token);
    same([early2.status, early2.message], [409, "This order waits for the card payment. It can go on as soon as the money is there."], "nobody can pack it by mistake");
    same((await send("POST", "/orders/track", proof(first.id))).data.order.waitsForCard, true, "the page of the order knows that it waits");
    same((await send("POST", "/card-payments/pay", proof(first.id))).data.address, first.page, "opened again, it is the same page");
    same((await send("POST", "/card-payments/pay", { ...proof(first.id), phone: "(212) 555-0199" })).status, 404, "somebody with another phone number gets no page");
    const back = (await send("POST", "/card-payments/look", proof(first.id))).data;
    same([back.isPaid, back.toPay], [false, first.total], "coming back from the page without paying changes nothing");

    // --- 3. A stranger ---
    const paidNews = { news: { state: "paid", paymentId: "pay_false", amount: first.total, currency: "USD" } };
    const real = standIn.tell(first.page, keys.messages);
    same(
      await Promise.all([
        write(standIn.tell(first.page, "msg_of_a_stranger", paidNews)),
        write({ body: real.body.replace('"open"', '"paid"'), headers: real.headers }),
        write({ body: JSON.stringify(JSON.parse(real.body)), headers: real.headers }),
        write({ body: real.body, headers: { "content-type": "application/json" } }),
        write({ body: "", headers: {} }),
        write(standIn.tell(first.page, keys.messages, paidNews, Math.floor(Date.now() / 1000) - 3600)),
        write(standIn.tell(first.page, theirKeys.messages, paidNews))
      ]),
      [400, 400, 400, 400, 400, 400, 400],
      "a false, changed, tidied, unsigned, empty or old message, and one of another shop, are all refused"
    );
    same(await write(standIn.tell(first.page, theirKeys.messages, paidNews), other.store.id), 200, "another shop may say at its own address what it wants");
    same([await write(standIn.tell(first.page, keys.messages, { ...paidNews, reference: "665f1a2b3c4d5e6f7a8b9fff" })), await write(real, "665f1a2b3c4d5e6f7a8b9fff")], [200, 404], "a page or a shop that we do not know changes nothing");
    same(await books(first.id), ["unpaid", 0, []], "after all of that the order is still not paid");

    // --- 4. Paid, and told many times ---
    standIn.pay(first.page);
    same(await Promise.all(Array.from({ length: 12 }, () => write(standIn.tell(first.page, keys.messages)))), Array(12).fill(200), "the company tells us twelve times at the same moment");
    await write(standIn.tell(first.page, keys.messages));
    await write(standIn.tell(first.page, keys.messages, { news: { state: "ended" } }));
    same(await books(first.id), ["paid", first.total, [`${first.total} card paid`]], "the order is paid once");
    await until(() => mails.length >= 2);
    same([mails.length, mails.filter(({ to }) => to === person.customerEmail).length, (await notices()).filter((title) => title.startsWith("New order")).length], [2, 1, 1], "now the shopper and the shop hear about it, once each");
    same(mails.every(({ text }) => text.includes("Payment: Paid by card")), true, "and both emails say that it is paid");
    same((await send("PATCH", `/orders/${first.id}/status`, { status: "confirmed" }, owner.token)).status, 200, "and the shop can pack it");
    same((await send("POST", "/card-payments/pay", proof(first.id))).status, 409, "nobody gets a page for an order that is paid");

    // --- 5. The message is late ---
    const late = await buy();
    standIn.pay(late.page);
    const lateMessage = () => standIn.tell(late.page, keys.messages);
    const again = await send("POST", "/card-payments/pay", proof(late.id));
    same([again.status, again.message, await books(late.id)], [409, "This order is already paid. Thank you!", ["paid", late.total, [`${late.total} card paid`]]], "somebody who paid and presses “Pay” again is not asked for the money twice, although nobody told us yet");
    await write(lateMessage());
    same((await books(late.id))[2], [`${late.total} card paid`], "and when the message comes at last, it is the same payment");

    const looked = await buy();
    standIn.pay(looked.page);
    const [seen] = await Promise.all([send("POST", "/card-payments/look", proof(looked.id)), write(standIn.tell(looked.page, keys.messages)), send("POST", "/card-payments/look", proof(looked.id))]);
    same([seen.data.isPaid, seen.data.toPay, (await books(looked.id))[2]], [true, 0, [`${looked.total} card paid`]], "asking and being told at the same moment is one payment too");

    // --- 6. The database itself says no ---
    const direct = await buy();
    const order = (await inStore(async () => OrderModel.findById(direct.id)))!;
    const page = (await inStore(async () => PayPageModel.findOne({ orderId: direct.id }).lean()))!;
    const own = (payPage: Types.ObjectId, paymentId: string) => ({ amount: direct.total, paymentMethod: "card", paymentProvider: "other", paymentStatus: "paid", paymentReference: paymentId, gatewayTransactionId: paymentId, payPage, internalNotes: "", metadata: {} }) as const;
    const several = await inStore(() => Promise.allSettled(["pay_a", "pay_b", "pay_c"].map((paymentId) => createPaymentOfOrder(order, own(page._id, paymentId), null))));
    same(several.filter(({ status }) => status === "fulfilled").length, 1, "three servers at the same moment write one payment for a page");
    const sameId = await inStore(async () => (await PaymentTransactionModel.findOne({ payPage: page._id }).lean())!.gatewayTransactionId);
    const elsewhere = await inStore(() => createPaymentOfOrder(order, own(store._id, sameId), null).then(() => "written", (error: { code?: number }) => error.code));
    same(elsewhere, 11000, "one payment of the company never counts for a second page");
    const two = await inStore(() => Promise.allSettled([1, 2].map(() => new PayPageModel({ orderId: store._id, company: "stand-in", amount: 1, currency: "USD" }).save())));
    same(two.filter(({ status }) => status === "fulfilled").length, 1, "and two pages for one order are never open together");

    // --- 7. Money from somewhere else, and orders that are over ---
    const byHand = await buy();
    same((await send("PATCH", `/orders/${byHand.id}/mark-paid`, { paymentReference: "cash" }, owner.token)).status, 200, "the shop may write down that it got the money in another way");
    same([standIn.pages.get(byHand.page.split("/").at(-1)!)!.news.state, (await books(byHand.id))[0]], ["ended", "paid"], "then nobody can pay on the page any more");

    const both = await buy();
    standIn.pay(both.page);
    const tooLate = await send("PATCH", `/orders/${both.id}/mark-paid`, { paymentReference: "cash" }, owner.token);
    same([tooLate.status, tooLate.message, (await books(both.id))[2]], [409, "The customer has just paid by card. Please look at the order again.", [`${both.total} card paid`]], "when the customer was quicker, the shop is told instead of writing the money twice");

    const over = await buy();
    const held = await stock();
    standIn.how.isDown = true;
    same((await send("PATCH", `/orders/${over.id}/status`, { status: "cancelled" }, owner.token)).status, 503, "an order is not called off while nobody knows whether it is being paid");
    standIn.how.isDown = false;
    same([(await send("PATCH", `/orders/${over.id}/status`, { status: "cancelled" }, owner.token)).status, await stock()], [200, held + 1], "called off, its piece goes back on sale");
    same([standIn.pages.get(over.page.split("/").at(-1)!)!.news.state, (await send("POST", "/card-payments/pay", proof(over.id))).status], ["ended", 409], "and nobody can pay it any more");

    const gone = await buy();
    same([(await send("DELETE", `/orders/${gone.id}`, undefined, owner.token)).status, standIn.pages.get(gone.page.split("/").at(-1)!)!.news.state], [200, "ended"], "deleting an order ends its page too");

    // --- 8. With an invoice, and when the company is away ---
    standIn.how.isDown = true;
    const quiet = await orderByCard();
    standIn.how.isDown = false;
    same([quiet.status, quiet.data.payAt], [201, ""], "when the company does not answer, the order is there all the same");
    const quietId = quiet.data.order._id;
    same((await send("POST", `/invoices/order/${quietId}`, undefined, owner.token)).status, 201, "it may already have an invoice");
    const { address } = (await send("POST", "/card-payments/pay", proof(quietId))).data;
    standIn.pay(address);
    await write(standIn.tell(address, keys.messages));
    const invoice = await inStore(async () => InvoiceModel.findOne({ orderId: quietId }).lean());
    same([(await books(quietId))[0], invoice?.paymentStatus, invoice?.amountDue], ["paid", "paid", 0], "a little later it is paid, and so is its invoice");

    // --- 9. The keys go ---
    const open = await buy();
    same([(await send("DELETE", "/card-payments/companies/stand-in", undefined, owner.token)).status, standIn.pages.get(open.page.split("/").at(-1)!)!.news.state], [200, "ended"], "before the keys go, every open page is ended");
    same([(await orderByCard()).status, await write(standIn.tell(open.page, keys.messages)), (await send("GET", "/card-payments/companies", undefined, owner.token)).data.companies[0]!.isConnected], [400, 404, false], "afterwards nobody can order with a card");
    same((await send("GET", "/card-payments/companies", undefined, other.owner.token, other.store.slug)).data.companies[0]!.isConnected, true, "the other shop still has its own");
    console.log("Card door verification passed.");
  } finally {
    server.close();
    server.closeAllConnections();
    await AuditLogModel.deleteMany({ storeId: { $in: [store._id, other.store._id] } });
    await removeTestStore(store);
    await removeTestStore(other.store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
