/**
 * What a shop really earns, over real HTTP: the sales are those of Analytics, an order keeps the costs of
 * its day, refunds and parcels that came back are taken off, rent counts every month, and nobody who
 * should not see a cost does.
 * Works in its own temporary stores and removes them afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify earnings
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { InventoryModel } from "../models/inventory.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel, type StaffTier } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Row = { product: string; name: string; pieces: number; money: number; cost: number; left: number; isCostMissing: boolean };
type Month = { month: string; isRunning: boolean; isComplete: boolean; sales: number; refunded: number; taxes: number; goods: number; parcels: number; cameBack: number; other: number; profit: number; count: Record<string, number>; products: Row[]; onTheWay: { count: number; worth: number }; before: { month: string; sales: number; profit: number }; expenses: Array<{ _id: string; label: string; amount: number }> };
type Costs = { products: Array<{ _id: string; name: string; cost: number | null; sizes: Array<{ variantId: string; cost: number | null }> }>; counts: { all: number; missing: number } };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [store, other] = await Promise.all(["Verify Earnings", "Verify No Earnings"].map((name) => StoreModel.create({ name, slug: `${name.toLowerCase().replace(/ /g, "-")}-${stamp}`, status: "active" })));

  try {
    const hire = async (shop: typeof store, staffTier: StaffTier) => {
      const user = await UserModel.create({ name: staffTier, email: `${staffTier}-${shop!.slug}@example.invalid`, password: `Earn-${stamp}`, role: "store_admin", staffTier, storeId: shop!._id });
      return signAuthToken({ userId: user.id, role: "store_admin", storeId: shop!.id });
    };
    const [owner, viewer, helper, stranger] = await Promise.all([hire(store, "owner"), hire(store, "viewer"), hire(store, "staff"), hire(other, "owner")]);
    const send = async <T>(method: string, path: string, body?: unknown, token: string | null = owner!) => {
      const response = await fetch(`${API_BASE_URL}/api${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store!.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      return { status: response.status, text, data: (JSON.parse(text) as { data?: T }).data as T };
    };
    const must = async <T>(method: string, path: string, body?: unknown, token?: string | null) => {
      const answer = await send<T>(method, path, body, token);
      if (answer.status >= 300) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.text.slice(0, 300)}`);
      return answer.data;
    };
    // Awaited inside: a question to the database is sent when somebody waits for it, and by then it must know its shop.
    const inShop = <T>(work: () => PromiseLike<T>) => tenantContextStorage.run({ storeId: store!.id, role: null, userId: null, isPlatformAdmin: false }, async () => await work());

    const by = { createdBy: store!._id, updatedBy: store!._id };
    const [dress, shoes, kurta] = await inShop(async () => {
      const category = await CategoryModel.create({ name: "Clothes", slug: "clothes", ...by });
      const make = (name: string, price: number, more: object = {}) => ProductModel.create({ name, slug: name.toLowerCase(), category: category._id, price, stock: 50, sku: `${name}-${stamp}`, ...by, ...more });
      const size = (id: string) => ({ id, title: id.toUpperCase(), optionSignature: `size:${id}`, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: id.toUpperCase() }], stock: 10, enabled: true, sku: `${id}-${stamp}`, price: null, discountPrice: null });
      return [(await make("Dress", 1000)).id as string, (await make("Shoes", 3000)).id as string, (await make("Kurta", 2000, { variants: [size("s"), size("xl")] })).id as string];
    }) as [string, string, string];

    const month = async (query = "") => must<Month>("GET", `/earnings${query}`);
    const empty = await month();
    same([empty.sales, empty.profit, empty.isRunning, empty.products], [0, 0, true, []], "a new shop has earned nothing yet");

    // --- What things cost ---
    const readCosts = async (query = "") => must<Costs>("GET", `/earnings/costs${query}`);
    same((await readCosts()).counts, { all: 3, missing: 3 }, "no product has a cost at first");
    const cost = (product: string, amount: number | null, variantId = "") => ({ product, variantId, cost: amount });
    same((await send("PUT", "/earnings/costs", { costs: [cost(dress, 600)] }, viewer)).status, 403, "who may only look writes no cost down");
    same([(await send("GET", "/earnings/costs", undefined, helper)).status, (await send("GET", "/earnings", undefined, helper)).status, (await send("GET", "/earnings", undefined, null)).status], [403, 403, 401], "a helper and a visitor do not see what the shop pays and earns");
    same((await send("PUT", "/earnings/costs", { costs: [cost(dress, 1)] }, stranger)).status, 404, "another shop cannot write a cost for this one");
    await must("PUT", "/earnings/costs", { costs: [cost(dress, 600), cost(kurta, 900, "s")] });
    same([(await readCosts()).counts.missing, (await readCosts("?show=missing")).products.map(({ name }) => name)], [2, ["Kurta", "Shoes"]], "a product counts as done when every size has a cost");
    await must("PUT", "/earnings/costs", { costs: [cost(kurta, 1100, "xl")] });
    same((await readCosts(`?product=${kurta}`)).products.map(({ cost: whole, sizes }) => [whole, sizes.map((each) => each.cost)]), [[null, [900, 1100]]], "each size keeps its own cost");
    same(await inShop(async () => (await ProductModel.find().sort({ name: 1 }).select("stock").lean()).map(({ stock }) => stock)), [50, 50, 50], "writing a cost down changes no stock");

    // --- A real order, from the bag to the door ---
    await must("PUT", "/earnings/parcels", { parcel: 250, back: 150 });
    const person = { customerName: "Hina Khan", customerEmail: "hina@example.invalid", customerPhone: "0300 1234567", shippingAddress: "House 5, Street 2", city: "Lahore", paymentMethod: "cash_on_delivery" };
    const guest = async (path: string, body: unknown, bag?: string) => {
      const response = await fetch(`${API_BASE_URL}/api${path}`, { method: "POST", headers: { "Content-Type": "application/json", "x-store-slug": store!.slug, ...(bag ? { Authorization: `Bearer ${bag}` } : {}) }, body: JSON.stringify(body) });
      const text = await response.text();
      if (!response.ok) throw new Error(`FAILED: ${path} answered ${response.status}: ${text.slice(0, 300)}`);
      return { text, data: (JSON.parse(text) as { data: { guestToken: string; order: { _id: string; totalAmount: number; deliveryFee: number } } }).data };
    };
    const { guestToken } = (await guest("/cart", { product: dress, quantity: 2 })).data;
    await guest("/cart", { product: shoes, quantity: 1 }, guestToken);
    const checkout = await guest("/checkout", person, guestToken);
    const { order } = checkout.data;
    same(/"costs?"|costPrice|parcelCosts/.test(checkout.text), false, "the shopper's answer says nothing about costs");
    const remembered = async () => {
      for (let tries = 0; tries < 50; tries += 1) {
        const saved = await inShop(() => OrderModel.findById(order._id).select("costs").lean());
        if (saved?.costs) return [saved.costs.lines?.map((line) => line.cost), saved.costs.parcel, saved.costs.back];
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return "nothing";
    };
    same(await remembered(), [[600], 250, 150], "the order remembers the costs of its day");
    const waiting = await month();
    same([waiting.sales, waiting.onTheWay], [0, { count: 1, worth: order.totalAmount }], "an order on its way counts later, and is not forgotten");

    for (const status of ["confirmed", "processing", "shipped", "delivered"]) await must("PATCH", `/orders/${order._id}/status`, { status });
    const analytics = async () => (await must<{ overview: { totalRevenue: number } }>("GET", "/analytics/overview")).overview.totalRevenue;
    const first = await month();
    same([first.sales, await analytics()], [order.totalAmount, order.totalAmount], "the sales are the same as in Analytics");
    same([first.goods, first.parcels, first.profit, first.isComplete], [1200, 250, order.totalAmount - 1450, false], "goods and parcel are taken off, and the missing cost of the shoes is said");
    await must("PUT", "/earnings/costs", { costs: [cost(shoes, 1500)] });
    same([(await month()).goods, (await month()).isComplete], [2700, true], "a cost that is written down later counts for the orders before it");

    // --- A new price, and an old mistake ---
    const { changed } = await must<{ changed: unknown[] }>("PUT", "/earnings/costs", { costs: [cost(dress, 700)] });
    same([changed.length, (await month()).goods], [1, 2700], "a new price of the supplier leaves old orders as they were");
    await must("PUT", "/earnings/costs", { costs: [cost(dress, 650)], forOldOrders: true });
    same((await month()).goods, 2800, "a mistake is put right in the old orders too");

    const tracked = await send("POST", "/orders/track", { orderNumber: `ORD-${order._id.slice(-6)}`, phone: person.customerPhone }, null);
    const publicTexts = [tracked.text, ...(await Promise.all(["/settings", "/products/slug/dress", "/products?page=1&limit=20"].map((path) => send("GET", path, undefined, null)))).map(({ text }) => text)];
    same([tracked.status, publicTexts.some((text) => /"costs?"|costPrice|parcelCosts/.test(text))], [200, false], "no page of the store says what the shop pays");
    same((await send("GET", `/orders/${order._id}`, undefined, helper)).text.includes('"costs"'), false, "nor does the order page of a helper");

    // --- One order by itself, and what the courier really took ---
    const one = await must<{ state: string; left: number; parcel: number }>("PUT", `/earnings/orders/${order._id}`, { parcel: 400 });
    same([one.state, one.parcel, one.left], ["arrived", 400, order.totalAmount - 2800 - 400], "one order shows what it brings, with the real price of its parcel");
    same((await month()).parcels, 400, "and the month knows it too");
    same((await send("PUT", `/earnings/orders/${order._id}`, { parcel: 1 }, stranger)).status, 404, "another shop cannot reach it");

    // --- The dress comes back ---
    const { request } = await must<{ request: { _id: string } }>("POST", "/returns", { orderId: order._id, customerName: person.customerName, customerEmail: person.customerEmail, requestType: "return", reason: "size_issue", items: [{ productId: dress, name: "Dress", quantity: 1, unitPrice: 1000, total: 1000 }], requestedRefundAmount: 1000 });
    await must("PATCH", `/orders/${order._id}/mark-paid`, {});
    await must("PATCH", `/returns/${request._id}/approve`, { approvedRefundAmount: 1000 });
    await must("PATCH", `/returns/${request._id}/mark-received`, { itemCondition: "unopened", restockAllowed: true });
    await must("PATCH", `/returns/${request._id}/mark-refunded`, { refundedAmount: 1000 });
    const after = await month();
    same([after.sales, await analytics(), after.refunded], [order.totalAmount - 1000, order.totalAmount - 1000, 1000], "money given back is taken off in both places");
    same(after.products.map(({ name, pieces, money, cost: spent }) => [name, pieces, Math.round(money), spent]), [["Shoes", 1, 3000, 1500], ["Dress", 1, 1000, 650]], "it is taken off the dress, whose piece is on the shelf again");

    // --- Parcels nobody took, a sale at the counter, and last month ---
    const lastMonth = after.before.month;
    const put = (changes: object) => inShop(async () => (await OrderModel.create({ customerName: "Ali", customerPhone: "0321 7654321", shippingAddress: "x", items: [{ product: kurta, variantId: "xl", name: "Kurta", price: 2000, quantity: 1, total: 2000 }], subtotal: 2000, deliveryFee: 0, totalAmount: 2000, status: "delivered", paymentMethod: "cash_on_delivery", ...changes })).id as string);
    const before = await month();
    const lost = await put({ status: "shipped" });
    await must("PATCH", `/orders/${lost}/came-back`, { reason: "refused", isSellable: false });
    same((await month()).cameBack, 1100 + 250 + 150, "a parcel that came back costs both ways, and its ruined kurta");
    await put({ source: "counter" });
    await put({ source: "test" });
    const counter = await month();
    same([counter.sales - before.sales, counter.parcels - before.parcels, counter.goods - before.goods], [2000, 0, 1100], "a sale at the counter needs no parcel, and a test order counts nowhere");
    await put({ createdAt: new Date(`${lastMonth}-15T12:00:00Z`) });
    same([(await month()).before.sales, (await month(`?month=${lastMonth}`)).sales, (await month()).sales - counter.sales], [2000, 2000, 0], "each month has its own orders");

    // --- Adverts and rent ---
    const { expense: rent } = await must<{ expense: { _id: string } }>("POST", "/earnings/expenses", { label: "Rent", amount: 500, month: lastMonth, isMonthly: true });
    await must("POST", "/earnings/expenses", { label: "Adverts", amount: 300, month: counter.month });
    same([(await month()).other, (await month(`?month=${lastMonth}`)).other], [800, 500], "rent counts in every month, an advert in its own");
    await must("PATCH", `/earnings/expenses/${rent._id}`, { label: "Rent", amount: 600, month: counter.month });
    same([(await month()).other, (await month(`?month=${lastMonth}`)).other], [900, 500], "a higher rent leaves the months before alone");
    const newRent = (await month()).expenses.find(({ label }) => label === "Rent")!;
    same((await send("DELETE", `/earnings/expenses/${newRent._id}?month=${counter.month}`, undefined, viewer)).status, 403, "who may only look cannot take a cost away");
    await must("DELETE", `/earnings/expenses/${newRent._id}?month=${counter.month}`);
    same([(await month()).other, (await month(`?month=${lastMonth}`)).other], [300, 500], "the shop has moved out, and last month is still true");

    const full = await month();
    same(Math.round((full.sales - full.taxes - full.goods - full.parcels - full.cameBack - full.other) * 100), Math.round(full.profit * 100), "everything adds up");
    same((await month("?month=2020-01")).profit, 0, "a month without orders is empty");
    same((await send<Month>("GET", "/earnings", undefined, stranger)).data.sales, 0, "another shop sees nothing of it");
    same(await inShop(() => InventoryModel.countDocuments({ product: kurta })), 2, "there is one stock record for each size that has a cost");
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
