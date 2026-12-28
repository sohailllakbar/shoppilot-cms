/**
 * Writes down orders the way somebody in a shop does, over real HTTP: from WhatsApp, by phone without an
 * email, and at the counter. The amounts have to be those of the store, the pieces have to leave the stock,
 * and two taps make one order. Every amount is written out by hand. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify order-by-hand
 */
import { randomUUID } from "node:crypto";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CouponModel } from "../models/coupon.model.js";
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

type Placed = { order: { _id: string; status: string; paymentStatus: string; totalAmount: number; deliveryFee: number; discountLines: Array<{ label: string; amount: number }>; source: string; takenBy: { name: string }; shippingAddress: string; city: string; customerName: string; person?: string } };
type Quote = { subtotal: number; deliveryFee: number; discount: number; totalAmount: number; cityNeeded: boolean; problem: string };
type People = { people: Array<{ key: string; name: string; phone: string; email: string; address: string; city: string; orders: number }> };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify By Hand", slug: `verify-by-hand-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const person = (name: string, staffTier: StaffTier) => UserModel.create({ name, email: `verify-by-hand-${staffTier}-${stamp}@example.invalid`, password: `ByHand-${stamp}`, role: "store_admin", staffTier, storeId: store._id });
      const [owner, helper, viewer] = await Promise.all([person("Olga Owner", "owner"), person("Sami Staff", "staff"), person("Vera Viewer", "viewer")]);
      const tokenOf = (user: { id: string }) => signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      await getStoreSettings();
      await SettingsModel.updateOne({}, { deliveryFee: 200, freeDeliveryThreshold: 5000, cashOnDeliveryEnabled: true, bankTransferEnabled: true, bankTransferDetails: "Bank 1, 000" });
      await CouponModel.create({ code: "TEN", title: "Ten off", discountType: "percentage", discountValue: 10 });
      const category = await CategoryModel.create({ name: "Dresses", slug: "dresses", ...by });
      const size = (id: string) => ({ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: id });
      const variant = (id: string, price: number) => ({ id, title: id, optionSignature: `size:${id}`, optionValues: [size(id)], stock: 5, price });
      const [dress, scarf, sample] = await ProductModel.create([
        { name: "Dress", slug: "dress", category: category._id, price: 3000, stock: 10, sku: `H-D-${stamp}`, sizes: ["Small", "Large"], variants: [variant("Small", 3000), variant("Large", 3400)], ...by },
        { name: "Scarf", slug: "scarf", category: category._id, price: 1000, discountPrice: 800, stock: 3, sku: `H-S-${stamp}`, ...by },
        { name: "Only a sample", slug: "only-a-sample", category: category._id, price: 100, stock: 3, sku: `H-X-${stamp}`, isSample: true, ...by }
      ]);
      const send = async <T>(method: string, path: string, body?: unknown, user: { id: string } = owner) => {
        const response = await fetch(`${API_BASE_URL}/api/orders/by-hand${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenOf(user)}` }, body: body ? JSON.stringify(body) : undefined });
        const answer = (await response.json()) as { message?: string; data?: T };
        if (response.status >= 400) console.log(`  ${method} ${path || "/"}: ${response.status} ${answer.message ?? ""}`);
        return { status: response.status, message: answer.message ?? "", data: answer.data as T };
      };
      const stockOf = async (id: unknown) => (await ProductModel.findById(id).lean())!;

      const large = { product: dress!.id, quantity: 1, selectedOptions: [size("Large")] };
      const hina = { from: "whatsapp", items: [large, { product: scarf!.id, quantity: 2 }], paymentMethod: "cash_on_delivery", customerName: "Hina Malik", customerPhone: "0300 1234567", customerEmail: "hina@example.invalid", shippingAddress: "House 5, Street 2", city: "Lahore" };

      // 3400 + 2 x 800 = 5000, which is just enough for free delivery.
      const quote = (await send<Quote>("POST", "/quote", hina)).data;
      same([quote.subtotal, quote.deliveryFee, quote.totalAmount, quote.problem], [5000, 0, 5000, ""], "the sum is worked out as in the store, with the lower price and free delivery");
      const cheaper = (await send<Quote>("POST", "/quote", { ...hina, items: [large], couponCode: "ten", less: 60, lessReason: "For the late parcel" })).data;
      same([cheaper.subtotal, cheaper.discount, cheaper.deliveryFee, cheaper.totalAmount], [3400, 400, 200, 3200], "a code and something agreed come off, and delivery is added");
      same((await send<Quote>("POST", "/quote", { ...hina, items: [{ product: scarf!.id, quantity: 1 }], less: 9000 })).data.totalAmount, 200, "never more off than the products cost");

      const ticket = randomUUID();
      const [first, second] = await Promise.all([send<Placed>("POST", "", { ...hina, ticket, expectedTotal: 5000 }, helper), send<Placed>("POST", "", { ...hina, ticket, expectedTotal: 5000 }, helper)]);
      same([first.status, second.status, first.data.order._id === second.data.order._id, await OrderModel.countDocuments()], [201, 201, true, 1], "two taps at the same moment make one order");
      const { order } = first.data;
      same([order.status, order.paymentStatus, order.source, order.takenBy.name, order.shippingAddress, order.city], ["confirmed", "unpaid", "whatsapp", "Sami Staff", "House 5, Street 2, Lahore", "Lahore"], "the order says where it came from and who wrote it down, and waits to be packed");
      const [dressNow, scarfNow] = [await stockOf(dress!._id), await stockOf(scarf!._id)];
      same([dressNow.stock, dressNow.variants.map(({ stock }) => stock), scarfNow.stock], [9, [5, 4], 1], "the right size left the stock, once");

      same((await send("POST", "", { ...hina, ticket: randomUUID() }, helper)).message, "Only 1 items available in stock for Scarf", "what is not there cannot be promised");
      same((await send("POST", "", { ...hina, items: [large], ticket: randomUUID(), expectedTotal: 3400 })).status, 409, "another total than the one told to the customer is said first");
      same((await send("POST", "", { ...hina, items: [large], ticket: randomUUID(), less: 100 }, helper)).status, 403, "a helper cannot give something off");
      same((await send("POST", "", { ...hina, items: [large], ticket: randomUUID() }, viewer)).status, 403, "somebody who may only look cannot write an order");
      same((await send("POST", "", { ...hina, items: [{ product: sample!.id, quantity: 1 }], ticket: randomUUID() })).status, 409, "a sample is not sold");
      same((await send("POST", "", { ...hina, items: [{ product: dress!.id, quantity: 1 }], ticket: randomUUID() })).status, 400, "a dress without a size is asked about");
      same(await OrderModel.countDocuments(), 1, "none of these left an order behind");

      // By phone, and nobody spells out an email.
      const bilal = { ...hina, from: "phone", items: [large], customerName: "Bilal", customerPhone: "0321-7654321", customerEmail: "", shippingAddress: "Shop 9", city: "Multan", paymentMethod: "bank_transfer", isPaid: true };
      const paid = (await send<Placed>("POST", "", { ...bilal, ticket: randomUUID() })).data.order;
      same([paid.paymentStatus, paid.totalAmount, paid.person], ["paid", 3600, "3217654321"], "an order without an email, with the money already here");
      const again = (await send<Placed>("POST", "", { ...bilal, customerPhone: "+92 321 7654321", isPaid: false, ticket: randomUUID() })).data.order;
      same(again.person, "3217654321", "the same phone written in another way is the same person");
      same((await send<Placed>("POST", "", { ...hina, items: [large], customerEmail: "", customerPhone: "+92 300 1234567", ticket: randomUUID() })).data.order.person, "hina@example.invalid", "a known phone belongs to the person who has an email");

      const { people } = (await send<People>("GET", "/people?search=0321%20765", undefined, helper)).data;
      same(people.map(({ key, name, address, city, orders }) => [key, name, address, city, orders]), [["3217654321", "Bilal", "Shop 9", "Multan", 2]], "a few digits bring back who it is and where the last parcel went");
      same((await send<People>("GET", "/people?search=hina")).data.people.map(({ email, orders }) => [email, orders]), [["hina@example.invalid", 2]], "and so does a name, once for each person");

      // At the counter: cash, taken along, nobody asked for a name.
      const counter = (await send<Placed>("POST", "", { from: "counter", items: [{ product: scarf!.id, quantity: 1 }], paymentMethod: "cash", ticket: randomUUID() }, helper)).data.order;
      same([counter.status, counter.paymentStatus, counter.deliveryFee, counter.totalAmount, counter.customerName, counter.shippingAddress], ["delivered", "paid", 0, 800, "At the counter", ""], "a sale at the counter is paid and done, without delivery");
      same((await PaymentTransactionModel.find({ orderId: counter._id }).lean()).map(({ amount, paymentMethod, customerEmail }) => [amount, paymentMethod, customerEmail]), [[800, "cash", ""]], "its cash is in the books");
      same((await stockOf(scarf!._id)).stock, 0, "and its scarf has left the shelf");

      const ask = async (path: string) => ((await (await fetch(`${API_BASE_URL}/api/customers${path}`, { headers: { Authorization: `Bearer ${tokenOf(owner)}` } })).json()) as { data: { customers: Array<{ key: string; orders: number }>; customer: { name: string; email: string; orders: number }; orders: unknown[] } }).data;
      same((await ask("?sort=name")).customers.map(({ key, orders }) => [key, orders]), [["3217654321", 2], ["hina@example.invalid", 2]], "the customer list has both people, and not the nobody from the counter");
      const page = await ask("/email/3217654321");
      same([page.customer.name, page.customer.email, page.orders.length], ["Bilal", "", 2], "somebody without an email has a page too");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
