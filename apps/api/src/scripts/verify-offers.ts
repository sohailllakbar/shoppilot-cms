/**
 * Buys with every kind of offer the way shoppers do, over real HTTP: a set, buy two get one, a free gift
 * and a first order. The amounts have to be the same in the bag, at checkout, on the order and on the
 * invoice, with a code on top, and each product has to leave its own stock. Every amount is written out by hand. Works in its own temporary store and removes it afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify offers
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Line = { label: string; amount: number };
type Bag = { subtotal: number; discount: number; total: number; totalItems: number; offers: Line[]; freeGift: { name: string } | null; hints: Array<{ kind: string; missing?: number; product?: string }> };
type Totals = { subtotal: number; discount: number; deliveryFee: number; totalAmount: number; discountLines: Line[]; items: Array<{ name: string; price: number; quantity: number }>; firstOrder: { state: string } | null };
type OfferAnswer = { offer: { _id: string; apart: number; together: number; status: string } };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Offers", slug: `verify-offers-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-offers-${stamp}@example.invalid`, password: `Offers-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Dresses", slug: "dresses", ...by });
      const size = (id: string) => ({ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: id });
      const variant = (id: string, price: number) => ({ id, title: id, optionSignature: `size:${id}`, optionValues: [size(id)], stock: 5, price });
      const [dress, scarf, bag] = await ProductModel.create([
        { name: "Dress", slug: "dress", category: category._id, price: 3000, stock: 10, sku: `O-D-${stamp}`, sizes: ["Small", "Large"], variants: [variant("Small", 3000), variant("Large", 3400)], ...by },
        { name: "Scarf", slug: "scarf", category: category._id, price: 1000, stock: 8, sku: `O-S-${stamp}`, ...by },
        { name: "Bag", slug: "bag", category: category._id, price: 2000, stock: 2, sku: `O-B-${stamp}`, ...by }
      ]);
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const send = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        const answer = (await response.json()) as { message?: string; data?: T };
        return { status: response.status, message: answer.message ?? "", data: answer.data as T };
      };
      const must = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const answer = await send<T>(method, path, body, token);
        if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
        return answer.data;
      };
      const admin = <T>(method: string, path: string, body?: unknown) => must<T>(method, path, body, ownerToken);
      const item = (product: { id: string }, chosen?: string) => ({ product: product.id, quantity: 1, selectedOptions: chosen ? [size(chosen)] : [] });
      const together = (token: string | undefined, ...items: unknown[]) => send<{ cart: Bag; guestToken?: string }>("POST", "/api/cart/together", { items }, token);
      const bagOf = async (token: string) => (await must<{ cart: Bag }>("GET", "/api/cart", undefined, token)).cart;
      const money = (cart: Bag) => [cart.subtotal, cart.discount, cart.total, cart.offers.map(({ label, amount }) => `${label} ${amount}`)];
      const pieces = async () => {
        const [first, second] = await Promise.all([ProductModel.findById(dress!._id).lean(), ProductModel.findById(scarf!._id).lean()]);
        return [first!.variants.map(({ stock }) => stock), second!.stock];
      };

      // --- The owner makes a set ---
      const look = { name: "Summer look", products: [dress!.id, scarf!.id] };
      const refusals = await Promise.all([
        { ...look, price: 4000 },
        { ...look, price: 3500, percent: 10 },
        { ...look },
        { ...look, products: [dress!.id, dress!.id], price: 100 },
        { ...look, products: [dress!.id, "64b0000000000000000000ff"], price: 100 }
      ].map((body) => send("POST", "/api/offers", body, ownerToken)));
      same(refusals.map(({ status }) => status), [400, 400, 400, 400, 400], "a set that saves nothing, has two prices or none, or misses a product is refused");
      const { offer } = await admin<OfferAnswer>("POST", "/api/offers", { ...look, price: 3500 });
      same([offer.apart, offer.together, offer.status], [4000, 3500, "running"], "the owner sees what it costs apart and together");
      const { sets } = await must<{ sets: Array<{ name: string; price: number; products: Array<{ name: string }> }> }>("GET", "/api/products/slug/scarf");
      same(sets.map(({ name, price, products }) => [name, price, products.map((product) => product.name)]), [["Summer look", 3500, ["Dress", "Scarf"]]], "the product page shows the set, in the owner's order");

      // --- A shopper buys it ---
      const first = await together(undefined, item(dress!, "Small"), item(scarf!));
      const guest = first.data.guestToken!;
      same([first.status, ...money(first.data.cart)], [201, 4000, 500, 3500, ["Set: Summer look 500"]], "both are in the bag at once, for the price of the set");
      const refused = await together(guest, item(bag!), item(dress!));
      same([refused.status, (await bagOf(guest)).totalItems], [400, 2], "when one product of several cannot be added, nothing is added");
      const larger = await together(undefined, item(dress!, "Large"), item(scarf!));
      same(money(larger.data.cart), [4400, 500, 3900, ["Set: Summer look 500"]], "a dearer size adds its difference");
      await must("POST", "/api/cart", item(scarf!), larger.data.guestToken);
      same(money(await bagOf(larger.data.guestToken!)), [5400, 500, 4900, ["Set: Summer look 500"]], "a second scarf costs its own price");

      await admin("POST", "/api/coupons", { code: "TENTH", title: "Tenth", discountType: "percentage", discountValue: 10 });
      const summary = await must<{ summary?: Totals } & Totals>("POST", "/api/checkout/summary", { couponCode: "TENTH", city: "Lahore" }, guest);
      const atCheckout = summary.summary ?? summary;
      const lines = [{ label: "Set: Summer look", amount: 500 }, { label: "Code TENTH", amount: 350 }];
      same([atCheckout.subtotal, atCheckout.discount, atCheckout.totalAmount - atCheckout.deliveryFee, atCheckout.discountLines], [4000, 850, 3150, lines], "a code takes its part of what is left after the set");

      const before = await pieces();
      const { order } = await must<{ order: Totals & { _id: string } }>("POST", "/api/checkout", { customerName: "Hina", customerEmail: "hina@example.invalid", customerPhone: "0300 0000000", shippingAddress: "House 1", city: "Lahore", couponCode: "TENTH", expectedTotal: atCheckout.totalAmount, paymentMethod: "cash_on_delivery" }, guest);
      same([order.discount, order.totalAmount, order.discountLines], [850, atCheckout.totalAmount, lines], "the order has the same total, and says why");
      same([before, await pieces()], [[[5, 5], 8], [[4, 5], 7]], "each product of the set leaves its own stock");
      const { invoice } = await admin<{ invoice: { grandTotal: number; discountAmount: number; discountLines: Line[] } }>("POST", `/api/invoices/order/${order._id}`);
      same([invoice.grandTotal, invoice.discountAmount, invoice.discountLines], [order.totalAmount, 850, lines], "the invoice shows the same");
      await admin("PATCH", `/api/orders/${order._id}/status`, { status: "cancelled" });
      same(await pieces(), before, "a cancelled order puts every product back");

      // --- The owner changes it ---
      const later = larger.data.guestToken!;
      await admin("PATCH", `/api/offers/${offer._id}`, { percent: 10, price: null });
      same(money(await bagOf(later)), [5400, 440, 4960, ["Set: Summer look 440"]], "percent off counts what the chosen size costs");
      await admin("PATCH", `/api/offers/${offer._id}`, { isActive: false });
      same(money(await bagOf(later)), [5400, 0, 5400, []], "switched off, the bag costs the normal prices again");
      await admin("PATCH", `/api/offers/${offer._id}`, { isActive: true, startDate: "2020-01-01", endDate: "2020-01-02" });
      same((await bagOf(later)).discount, 0, "after its last day a set is over");
      await admin("PATCH", `/api/offers/${offer._id}`, { startDate: null, endDate: null });
      const live = async () => (await must<{ sets: unknown[] }>("GET", "/api/offers/sets")).sets.length;
      const shown = await live();
      await admin("PATCH", `/api/products/${scarf!.id}`, { isActive: false });
      same([shown, await live()], [1, 0], "a set with a hidden product is not shown");
      await admin("DELETE", `/api/products/${scarf!.id}`);
      const { offers } = await admin<{ offers: Array<{ missing: number }> }>("GET", "/api/offers");
      same(offers.map(({ missing }) => missing), [1], "the owner sees that a product of the set is gone");
      await admin("PATCH", `/api/offers/${offer._id}`, { isActive: false });
      await admin("DELETE", `/api/offers/${offer._id}`);
      same((await admin<{ offers: unknown[] }>("GET", "/api/offers")).offers, [], "and can delete it");

      // --- Buy two get one, a free gift, and a first order ---
      const [ring, clip] = await ProductModel.create([
        { name: "Ring", slug: "ring", category: category._id, price: 1000, stock: 20, sku: `O-R-${stamp}`, ...by },
        { name: "Clip", slug: "clip", category: category._id, price: 300, stock: 1, sku: `O-C-${stamp}`, ...by }
      ]);
      const wrong = await Promise.all([
        { kind: "more", name: "x", free: 1 },
        { kind: "more", name: "x", buy: 2, free: 1, scope: "category" },
        { kind: "gift", name: "x", products: [clip!.id] },
        { kind: "gift", name: "x", amount: 100, products: [dress!.id] },
        { kind: "first", name: "x" },
        { kind: "first", name: "x", percent: 10, amount: 100 }
      ].map((body) => send("POST", "/api/offers", body, ownerToken)));
      same(wrong.map(({ status }) => status), [400, 400, 400, 400, 400, 400], "an offer without what it needs, or a gift with sizes, is refused");
      await admin("POST", "/api/offers", { kind: "more", name: "Buy 2, get 1 free", buy: 2, free: 1, scope: "category", category: category.id });
      await admin("POST", "/api/offers", { kind: "gift", name: "A clip from Rs 2,500", amount: 2500, products: [clip!.id] });
      await admin("POST", "/api/offers", { kind: "first", name: "10% off your first order", percent: 10 });
      same((await send("POST", "/api/offers", { kind: "first", name: "Another", amount: 100 }, ownerToken)).status, 409, "there is one offer for first orders at a time");
      const told = async () => (await must<{ offers: Array<{ name: string }> }>("GET", "/api/products/slug/ring")).offers.map(({ name }) => name);
      same(await told(), ["Buy 2, get 1 free", "A clip from Rs 2,500", "10% off your first order"], "the product page tells about all of them");

      const hintsOf = (cart: Bag) => cart.hints.map(({ kind, missing }) => (missing ? `${kind} ${missing}` : kind));
      const two = await send<{ cart: Bag; guestToken: string }>("POST", "/api/cart", { product: ring!.id, quantity: 2 });
      const buyer = two.data.guestToken;
      same([...money(two.data.cart), hintsOf(two.data.cart)], [2000, 0, 2000, [], ["more", "gift 500", "first"]], "with two, one more is worth it, and the gift is Rs 500 away");
      const setRings = async (quantity: number) => (await must<{ cart: Bag }>("PATCH", `/api/cart/${ring!.id}`, { quantity }, buyer)).cart;
      const three = await setRings(3);
      same([...money(three), three.freeGift, hintsOf(three)], [3000, 1000, 2000, ["Buy 2, get 1 free 1000"], null, ["gift 500", "first"]], "the third is free, and what it saves does not count for the gift");
      const four = await setRings(4);
      same([...money(four), four.freeGift?.name, hintsOf(four)], [4000, 1000, 3000, ["Buy 2, get 1 free 1000"], "Clip", ["first"]], "now the gift comes too");

      const buyerIs = { customerEmail: "sana@example.invalid", customerPhone: "0300 7654321" };
      const summaryFor = (body: object) => must<Totals>("POST", "/api/checkout/summary", { city: "Lahore", ...body }, buyer);
      const unknown = await summaryFor({});
      same([unknown.firstOrder?.state, unknown.totalAmount - unknown.deliveryFee], ["ask", 3000], "nobody knows yet whether it is a first order");
      const known = await summaryFor({ ...buyerIs, couponCode: "TENTH" });
      const all = [{ label: "Buy 2, get 1 free", amount: 1000 }, { label: "10% off your first order", amount: 300 }, { label: "Code TENTH", amount: 270 }];
      same([known.firstOrder?.state, known.totalAmount - known.deliveryFee, known.discountLines], ["yes", 2430, all], "a first order pays less, and each part works on what is left");
      const stocks = async () => Promise.all([ring!, clip!].map(async ({ _id }) => (await ProductModel.findById(_id).lean())!.stock));
      const { order: big } = await must<{ order: Totals & { _id: string } }>("POST", "/api/checkout", { ...buyerIs, customerName: "Sana", shippingAddress: "House 2", city: "Lahore", couponCode: "TENTH", expectedTotal: known.totalAmount, paymentMethod: "cash_on_delivery" }, buyer);
      same([big.totalAmount, big.discountLines, big.items.map(({ name, price, quantity }) => [name, price, quantity])], [known.totalAmount, all, [["Ring", 1000, 4], ["Clip (free gift)", 0, 1]]], "the order has all of it, and the gift for nothing");
      same(await stocks(), [16, 0], "the gift leaves the stock too");
      same(await told(), ["Buy 2, get 1 free", "10% off your first order"], "a gift that is gone is not promised any more");
      const { invoice: bigInvoice } = await admin<{ invoice: { grandTotal: number } }>("POST", `/api/invoices/order/${big._id}`);
      same(bigInvoice.grandTotal, big.totalAmount, "and the invoice has the same total");

      const again = await send<{ guestToken: string }>("POST", "/api/cart", { product: ring!.id, quantity: 1 });
      const stateFor = async (who: object) => (await must<Totals>("POST", "/api/checkout/summary", { city: "Lahore", ...who }, again.data.guestToken)).firstOrder?.state;
      same([await stateFor({ ...buyerIs, customerEmail: "other@example.invalid", customerPhone: "+92 300 7654321" }), await stateFor({ ...buyerIs, customerPhone: "0301 1111111" }), await stateFor({ customerEmail: "new@example.invalid", customerPhone: "0301 1111111" })], ["no", "no", "yes"], "the same phone or the same email is not a first order any more");
      await admin("PATCH", `/api/orders/${big._id}/status`, { status: "cancelled" });
      same([await stocks(), await stateFor(buyerIs)], [[20, 1], "yes"], "a cancelled order gives everything back, and does not count");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
