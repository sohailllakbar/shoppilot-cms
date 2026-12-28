/**
 * Gift cards and credit, over real HTTP: a balance is never wrong. Two orders at the same second cannot
 * spend the same money, a cancelled order gives it back once, a return as credit is written once however
 * often somebody clicks, and at the end every balance is the sum of its own movements.
 * Every amount is written out by hand. Works in its own temporary stores.
 *
 *   pnpm --filter @shoppilot/api run verify gift-cards
 */
import { randomUUID } from "node:crypto";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { GiftCardModel } from "../models/giftCard.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel, type StaffTier } from "../models/user.model.js";
import { getStoreSettings } from "../services/settings.service.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Card = { _id: string; code?: string; end: string; kind: string; amount: number; left: number; state: string; name?: string; moves: Array<{ kind: string; amount: number; order?: string; note: string; by: string }> };
type Order = { _id: string; totalAmount: number; paidSoFar: number; paymentStatus: string; paymentMethod: string; refundedAmount: number; status: string; credits: Array<{ end: string; amount: number; why: string }> };
type Summary = { totalAmount: number; toPay: number; couponCode: string | null; credits: Array<{ end: string; amount: number; left: number }> };
type Invoice = { grandTotal: number; amountPaid: number; amountDue: number; paymentStatus: string; invoiceStatus: string };

let visitors = 0;

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [store, other] = await Promise.all(["Verify Gift Cards", "Verify No Gift Cards"].map((name) => StoreModel.create({ name, slug: `${name.toLowerCase().replace(/ /g, "-")}-${stamp}`, status: "active" })));

  try {
    const hire = async (shop: typeof store, staffTier: StaffTier) => {
      const user = await UserModel.create({ name: `The ${staffTier}`, email: `${staffTier}-${shop!.slug}@example.invalid`, password: `Gift-${stamp}`, role: "store_admin", staffTier, storeId: shop!._id });
      return signAuthToken({ userId: user.id, role: "store_admin", storeId: shop!.id });
    };
    const [owner, viewer, helper, stranger] = await Promise.all([hire(store, "owner"), hire(store, "viewer"), hire(store, "staff"), hire(other, "owner")]);
    const send = async <T>(method: string, path: string, body?: unknown, token: string | null = owner!, slug = store!.slug) => {
      const from = `10.7.${visitors >> 8}.${visitors++ & 255}`;
      const response = await fetch(`${API_BASE_URL}/api${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": slug, "x-forwarded-for": from, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      const answer = JSON.parse(text) as { data?: T; message?: string };
      return { status: response.status, text, message: answer.message ?? "", data: answer.data as T };
    };
    const must = async <T>(method: string, path: string, body?: unknown, token?: string | null) => {
      const answer = await send<T>(method, path, body, token);
      if (answer.status >= 300) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.text.slice(0, 300)}`);
      return answer.data;
    };
    // Awaited inside: a question to the database is sent when somebody waits for it, and by then it must know its shop.
    const inShop = <T>(work: () => PromiseLike<T>) => tenantContextStorage.run({ storeId: store!.id, role: null, userId: null, isPlatformAdmin: false }, async () => await work());

    const by = { createdBy: store!._id, updatedBy: store!._id };
    const dress = await inShop(async () => {
      await getStoreSettings();
      await SettingsModel.updateOne({}, { deliveryFee: 200, freeDeliveryThreshold: null, cashOnDeliveryEnabled: true, bankTransferEnabled: true, bankTransferDetails: "Bank 1, 000" });
      const category = await CategoryModel.create({ name: "Clothes", slug: "clothes", ...by });
      return (await ProductModel.create({ name: "Dress", slug: "dress", category: category._id, price: 1000, stock: 500, sku: `G-${stamp}`, ...by })).id as string;
    });

    // --- Making a card, and who may ---
    const isAsked = async () => (await must<{ settings: { hasGiftCards?: boolean } }>("GET", "/settings", undefined, null)).settings.hasGiftCards ?? false;
    same(await isAsked(), false, "a shop without gift cards does not ask for them");
    const make = async (amount: number, more: object = {}) => (await must<{ card: Card }>("POST", "/gift-cards", { amount, kind: "present", ...more })).card;
    const first = await make(500, { kind: "sold", paidBy: "cash", name: "Hina", message: "Happy birthday" });
    same([/^GC(-[2-9A-Z]{4}){3}$/.test(first.code ?? ""), first.left, first.state, first.moves.map(({ kind, amount, by: who }) => [kind, amount, who])], [true, 500, "open", [["start", 500, "The owner"]]], "a new card has a code and its whole amount");
    same(await isAsked(), true, "from now on the store asks for gift cards");
    same(await inShop(async () => (await PaymentTransactionModel.find().lean()).map(({ amount, paymentMethod, paymentStatus }) => [amount, paymentMethod, paymentStatus])), [[500, "cash", "paid"]], "the money for a sold card is written down");
    const tries = [viewer, helper, null].map((token) => send("POST", "/gift-cards", { amount: 5, kind: "present" }, token));
    same((await Promise.all(tries)).map(({ status }) => status), [403, 403, 401], "only the owner and a manager make cards");
    const seen = await send<{ card: Card }>("GET", `/gift-cards/${first._id}`, undefined, viewer);
    same([seen.status, seen.data.card.left, seen.text.includes(first.code!)], [200, 500, false], "who may only look sees the balance and not the code");
    same((await send("GET", `/gift-cards/${first._id}`, undefined, stranger, other!.slug)).status, 404, "another shop cannot open it");

    const look = (code: string, slug?: string) => send<{ card: Card }>("POST", "/gift-cards/look", { code }, null, slug);
    const typed = await look(first.code!.toLowerCase().replace(/-/g, " "));
    same([typed.data.card.left, typed.data.card.state, typed.text.includes("moves")], [500, "open", false], "the shopper sees what is on it, however the code is typed");
    same([(await look("GC-2222-2222-2222")).status, (await look(first.code!, other!.slug)).status], [404, 404], "an unknown code, and the code of another shop, are nothing");

    // --- Paying a part ---
    const person = { customerName: "Hina Khan", customerEmail: "hina@example.invalid", customerPhone: "0300 1234567", shippingAddress: "House 5, Street 2", city: "Lahore", paymentMethod: "cash_on_delivery" };
    const fillBag = async (quantity = 1) => (await must<{ guestToken: string }>("POST", "/cart", { product: dress, quantity }, null)).guestToken;
    const order = async (more: object, quantity = 1) => send<{ order: Order }>("POST", "/checkout", { ...person, ...more }, await fillBag(quantity));
    const buy = async (more: object, quantity = 1) => {
      const answer = await order(more, quantity);
      if (answer.status !== 201) throw new Error(`FAILED: the checkout answered ${answer.status}: ${answer.text.slice(0, 300)}`);
      return answer.data.order;
    };
    const card = async (id: string) => (await must<{ card: Card }>("GET", `/gift-cards/${id}`)).card;
    const read = async (id: string) => (await must<{ order: Order }>("GET", `/orders/${id}`)).order;

    const summary = await must<Summary>("POST", "/checkout/summary", { city: "Lahore", paymentMethod: "cash_on_delivery", giftCodes: [first.code] }, await fillBag());
    same([summary.totalAmount, summary.toPay, summary.credits.map(({ end, amount, left }) => [end, amount, left])], [1200, 700, [[first.end, 500, 500]]], "the checkout shows what the card pays and what is left");
    same((await card(first._id)).left, 500, "looking takes nothing off the card");
    const inOneBox = await must<Summary>("POST", "/checkout/summary", { couponCode: first.code }, await fillBag());
    same([inOneBox.toPay, inOneBox.couponCode], [700, null], "the box for discount codes takes a gift card too");
    same((await order({ giftCodes: [first.code], expectedToPay: 650 })).status, 409, "an order whose rest is not the one on the screen is refused");
    same((await card(first._id)).left, 500, "and takes nothing off the card");

    const partly = await buy({ giftCodes: [first.code], expectedTotal: 1200, expectedToPay: 700 });
    same([partly.totalAmount, partly.paidSoFar, partly.paymentStatus, partly.paymentMethod, partly.credits.map(({ amount, why }) => [amount, why])], [1200, 500, "unpaid", "cash_on_delivery", [[500, "paid"]]], "the order costs the same, and a part of it is paid");
    same([(await card(first._id)).left, (await card(first._id)).state, (await card(first._id)).moves.at(-1)?.order], [0, "empty", partly._id], "the card is empty and says for which order");
    same([(await order({ giftCodes: [first.code] })).status, (await order({ giftCodes: ["GC-2222-2222-2222"] })).status], [400, 404], "an empty card and an unknown one are refused");
    const invoiceOf = async (id: string) => (await must<{ invoice: Invoice }>("POST", `/invoices/order/${id}`, {})).invoice;
    const bill = await invoiceOf(partly._id);
    same([bill.grandTotal, bill.amountPaid, bill.amountDue], [1200, 500, 700], "the invoice knows what the card has paid");
    await must("PATCH", `/orders/${partly._id}/mark-paid`, {});
    const whole = await read(partly._id);
    same([whole.paymentStatus, whole.paidSoFar, await inShop(async () => (await PaymentTransactionModel.find({ orderId: partly._id }).lean()).map(({ amount }) => amount))], ["paid", 1200, [700]], "only the rest is written down as money");

    // --- Paying for everything ---
    const big = await make(5000);
    const free = await buy({ giftCodes: [big.code], expectedToPay: 0 });
    same([free.paymentMethod, free.paymentStatus, free.paidSoFar, (await card(big._id)).left], ["store_credit", "paid", 1200, 3800], "a card that covers everything leaves nothing to choose and nothing to pay");
    same((await order({ paymentMethod: "store_credit" })).status, 400, "nobody can say so without a card");
    const small = await make(100);
    const both = await buy({ giftCodes: [small.code, big.code] });
    same([both.credits.map(({ amount }) => amount), (await card(big._id)).left], [[100, 1100], 2700], "two cards pay together");

    // --- At the same moment ---
    const race = await make(1500);
    const bags = await Promise.all(Array.from({ length: 2 }, () => fillBag()));
    const twice = await Promise.all(bags.map((bag) => send<{ order: Order }>("POST", "/checkout", { ...person, giftCodes: [race.code], expectedToPay: 0 }, bag)));
    same([twice.map(({ status }) => status).sort(), (await card(race._id)).left], [[201, 409], 300], "two orders at the same second cannot spend the same money");
    const crowd = await make(3000);
    const many = await Promise.all(Array.from({ length: 5 }, () => buy({ giftCodes: [crowd.code] }).catch((error: unknown) => String(error))));
    const placed = many.filter((each): each is Order => typeof each !== "string");
    const spent = placed.reduce((sum, each) => sum + each.paidSoFar, 0);
    same([spent, (await card(crowd._id)).left, placed.length >= 3], [3000, 0, true], "five orders at once take exactly what was on the card");

    // --- Cancelled, and opened again ---
    const status = (id: string, to: string) => must("PATCH", `/orders/${id}/status`, { status: to });
    const again = await make(1500);
    const changing = await buy({ giftCodes: [again.code] });
    const paidBill = await invoiceOf(changing._id);
    same([paidBill.paymentStatus, paidBill.amountDue], ["paid", 0], "an order paid by card has a paid invoice");
    await Promise.all([status(changing._id, "cancelled"), status(changing._id, "cancelled")]);
    same([(await card(again._id)).left, (await read(changing._id)).paymentStatus, (await read(changing._id)).paidSoFar], [1500, "refunded", 0], "a cancelled order gives the money back once, also after two clicks");
    same((await must<{ invoices: Invoice[] }>("GET", `/invoices/order/${changing._id}`)).invoices.map(({ invoiceStatus }) => invoiceStatus), ["cancelled"], "and its invoice is cancelled too");
    await buy({ giftCodes: [again.code] });
    await status(changing._id, "confirmed");
    const reopened = await read(changing._id);
    same([(await card(again._id)).left, reopened.paidSoFar, reopened.paymentStatus], [0, 300, "unpaid"], "an order that goes on takes what is still there, and the rest is to be paid");
    const doomed = await make(1200);
    const deleted = await buy({ giftCodes: [doomed.code] });
    await must("DELETE", `/orders/${deleted._id}`);
    same((await card(doomed._id)).left, 1200, "an order that is deleted before it was sent gives it back as well");

    // --- Credit instead of money ---
    const old = await make(500);
    const mixed = await buy({ giftCodes: [old.code] });
    await must("PATCH", `/orders/${mixed._id}/mark-paid`, {});
    const { request } = await must<{ request: { _id: string } }>("POST", "/returns", { orderId: mixed._id, customerName: person.customerName, customerEmail: person.customerEmail, requestType: "return", reason: "size_issue", items: [{ productId: dress, name: "Dress", quantity: 1, unitPrice: 1000, total: 1000 }], requestedRefundAmount: 1000 });
    await must("PATCH", `/returns/${request._id}/approve`, { approvedRefundAmount: 1000 });
    same((await send("PATCH", `/returns/${request._id}/mark-refunded`, { refundedAmount: 1000, refundMethod: "cash" })).status, 409, "what a gift card paid is not given back as money");
    const clicks = await Promise.all([1, 2, 3].map(() => send("PATCH", `/returns/${request._id}/mark-refunded`, { refundedAmount: 1000, refundMethod: "store_credit" })));
    same(clicks.filter(({ status: code }) => code === 200).length, 1, "three clicks give the credit once");
    const credit = await inShop(() => GiftCardModel.find({ returnRequest: request._id }).select("+code").lean());
    same([(await card(old._id)).left, credit.map(({ kind, left, name }) => [kind, left, name])], [500, [["return", 500, "Hina Khan"]]], "the old card gets its part back, and the money becomes a new card");
    const returned = await read(mixed._id);
    same([returned.refundedAmount, returned.paidSoFar], [1000, 200], "the order says what went back");
    same((await buy({ giftCodes: [credit[0]!.code] })).paidSoFar, 500, "the customer can spend it");

    // --- Ended, stopped, and put right by hand ---
    const late = await make(2000);
    await inShop(() => GiftCardModel.updateOne({ _id: late._id }, { validUntil: new Date(Date.now() - 60_000) }));
    same([(await order({ giftCodes: [late.code] })).status, (await look(late.code!)).data.card.state], [400, "expired"], "a card that has ended pays nothing");
    await must("PATCH", `/gift-cards/${late._id}`, { validUntil: "2099-12-31", isStopped: true });
    same((await order({ giftCodes: [late.code] })).status, 400, "a stopped card pays nothing");
    await must("PATCH", `/gift-cards/${late._id}`, { isStopped: false });
    same((await send("POST", `/gift-cards/${late._id}/change`, { amount: -2001, note: "Too much" })).status, 409, "nobody can take more off a card than there is");
    same((await send("POST", `/gift-cards/${late._id}/change`, { amount: 10 }, viewer)).status, 403, "who may only look changes nothing");
    await must("POST", `/gift-cards/${late._id}/change`, { amount: -500.5, note: "Paid at the counter" });
    same([(await card(late._id)).left, (await card(late._id)).moves.at(-1)?.note], [1499.5, "Paid at the counter"], "a change by hand keeps its reason");

    // --- At the counter ---
    const byHand = { from: "counter", items: [{ product: dress, quantity: 1 }], paymentMethod: "cash", giftCodes: [late.code] };
    const quote = await must<{ toPay: number; totalAmount: number }>("POST", "/orders/by-hand/quote", byHand);
    same([quote.totalAmount, quote.toPay], [1000, 0], "a card pays at the counter too");
    const sold = (await must<{ order: Order }>("POST", "/orders/by-hand", { ...byHand, ticket: randomUUID(), expectedToPay: 0 })).order;
    same([sold.paymentStatus, sold.paymentMethod, (await card(late._id)).left, await inShop(() => PaymentTransactionModel.countDocuments({ orderId: sold._id }))], ["paid", "store_credit", 499.5, 0], "and no cash is written down for it");

    // --- What the whole shop says ---
    const list = await must<{ cards: Card[]; open: { count: number; worth: number }; counts: { all: number } }>("GET", "/gift-cards?show=all&limit=100");
    const lefts = list.cards.filter(({ state }) => state === "open").map(({ left }) => left);
    same([list.open.count, list.open.worth, list.cards.length], [lefts.length, lefts.reduce((sum, left) => sum + left, 0), list.counts.all], "the list adds up what is still open");
    same(JSON.stringify(list).includes(first.code!), false, "and shows no whole code");
    same((await must<{ cards: Card[] }>("GET", `/gift-cards?show=all&search=${encodeURIComponent(first.code!)}`)).cards.map(({ _id }) => _id), [first._id], "a whole code finds its card");
    const tracked = await send("POST", "/orders/track", { orderNumber: `ORD-${partly._id.slice(-6)}`, phone: person.customerPhone }, null);
    same([tracked.status, tracked.text.includes(first.code!), (await send("GET", `/orders/${partly._id}`, undefined, helper)).text.includes(first.code!)], [200, false, false], "no order shows the whole code to anybody");
    same((await send<{ cards: Card[] }>("GET", "/gift-cards?show=all", undefined, stranger, other!.slug)).data.cards, [], "another shop has none of them");

    const [cards, orders] = await inShop(() => Promise.all([GiftCardModel.find().lean(), OrderModel.find().select("credits").lean()]));
    const cents = (amounts: number[]) => amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0);
    same(cards.filter(({ left, moves }) => left < 0 || Math.round(left * 100) !== cents(moves.map(({ amount }) => amount))).map(({ end }) => end), [], `the balance of all ${cards.length} cards is the sum of its movements`);
    const wrong = orders.filter(({ _id, credits }) => cards.some((each) => {
      const onCard = cents(each.moves.filter(({ order: id }) => id && String(id) === String(_id)).map(({ amount }) => amount));
      return cents(credits.filter((line) => String(line.card) === String(each._id)).map(({ amount }) => amount)) + onCard !== 0 && !each.returnRequest;
    }));
    same(wrong.length, 0, `all ${orders.length} orders and the cards say the same`);
  } finally {
    for (const shop of [store, other]) if (shop) await removeTestStore(shop);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
