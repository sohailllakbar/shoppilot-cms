/**
 * Buys a set the way shoppers do, over real HTTP: the price of the set in the bag, at checkout, on the
 * order and on the invoice, with a code on top, and the stock of each product in it. Every amount is
 * written out by hand. Works in its own temporary store and removes it afterwards.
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
type Bag = { subtotal: number; discount: number; total: number; totalItems: number; offers: Line[] };
type Totals = { subtotal: number; discount: number; deliveryFee: number; totalAmount: number; discountLines: Line[] };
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
