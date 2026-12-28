/**
 * Runs sales over a whole shop, over real HTTP: on everything, on a category and on a collection, one
 * over the other, with products edited, added and bought meanwhile, and sales that start and end by
 * their dates. The store, the bag and checkout must always ask the same price, and afterwards every
 * product must have exactly the prices its owner typed.
 * Works in its own temporary store and removes it afterwards, so it can run as often as you like.
 *
 *   pnpm --filter @shoppilot/api run verify sales
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { ProductModel } from "../models/product.model.js";
import { SaleModel } from "../models/sale.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { applySales, runDueSales } from "../services/sale.service.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
const dayMs = 24 * 60 * 60 * 1000;

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  logger.info(`PASSED: ${message}`);
};

type Sale = { _id: string; status: string; productCount: number; targetName: string };
type ShopProduct = { slug: string; price: number; discountPrice: number | null; saleEndsAt: string | null; sale?: unknown; variants: Array<{ discountPrice: number | null }> };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Sales", slug: `verify-sales-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Verify Owner", email: `verify-sales-owner-${stamp}@example.invalid`, password: `Sale-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const [dresses, bags] = await CategoryModel.create([{ name: "Dresses", slug: "dresses", ...by }, { name: "Bags", slug: "bags", ...by }]);
      const size = (id: string, label: string) => ({ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: label });
      const variant = (id: string, label: string, prices = {}) => ({ id: `dress-${id}`, title: label, optionSignature: `size:${id}`, optionValues: [size(id, label)], stock: 5, ...prices });
      const [dress, gown, bag] = await ProductModel.create([
        { name: "Dress", slug: "dress", category: dresses!._id, price: 2000, stock: 10, sku: `SALE-DRESS-${stamp}`, sizes: ["Small", "Large"], variants: [variant("s", "Small"), variant("l", "Large", { price: 2500 })], ...by },
        { name: "Gown", slug: "gown", category: dresses!._id, price: 9999, discountPrice: 5000, stock: 5, sku: `SALE-GOWN-${stamp}`, ...by },
        { name: "Bag", slug: "bag", category: bags!._id, price: 1500, discountPrice: 1400, stock: 5, sku: `SALE-BAG-${stamp}`, isActive: true, ...by }
      ]);

      const send = async <T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
        const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...headers }, body: body ? JSON.stringify(body) : undefined });
        const answer = (await response.json()) as { message?: string; data?: T };
        return { status: response.status, message: answer.message ?? "", data: answer.data as T };
      };
      const must = async <T>(method: string, path: string, body?: unknown, headers?: Record<string, string>) => {
        const answer = await send<T>(method, path, body, headers);
        if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
        return answer.data;
      };
      const asOwner = { Authorization: `Bearer ${signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id })}` };
      const admin = <T>(method: string, path: string, body?: unknown) => must<T>(method, path, body, asOwner);

      /** What shoppers see: the sale price of each product, with those of its sizes. */
      const shopPrices = async () => {
        const { items } = await must<{ items: ShopProduct[] }>("GET", `/api/products?limit=50&sort=name-asc&nocache=${Math.random()}`);
        return Object.fromEntries(items.map((item) => [item.slug, item.variants.length ? [item.discountPrice, ...item.variants.map((each) => each.discountPrice)] : item.discountPrice]));
      };
      const ownPrices = { dress: [null, null, null], gown: 5000, bag: 1400 };
      const inOrder = (prices: Record<string, unknown>) => Object.fromEntries(Object.keys(ownPrices).map((slug) => [slug, prices[slug]]));

      // Before it starts.
      const preview = await admin<{ productCount: number; cheaperAlready: number; examples: Array<{ salePrice: number }> }>("POST", "/api/sales/preview", { percent: 20 });
      same([preview.productCount, preview.cheaperAlready, preview.examples.map((each) => each.salePrice).sort()], [3, 1, [1200, 1600]], "the preview says how many products, and leaves out one that is cheaper already");
      same(inOrder(await shopPrices()), ownPrices, "a preview changes no price");

      // On everything, and a larger one on top.
      const { sale } = await admin<{ sale: Sale }>("POST", "/api/sales", { name: "Eid sale", percent: 20 });
      same(inOrder(await shopPrices()), { dress: [1600, null, 2000], gown: 5000, bag: 1200 }, "20% off everything; the gown keeps its lower price");
      const { sale: dressSale } = await admin<{ sale: Sale }>("POST", "/api/sales", { name: "Dress week", percent: 60, scope: "category", target: dresses!.id });
      same(inOrder(await shopPrices()), { dress: [800, null, 1000], gown: 3999, bag: 1200 }, "the larger sale wins where both fit");
      const { sales } = await admin<{ sales: Sale[] }>("GET", "/api/sales");
      same(sales.map((each) => [each.status, each.productCount, each.targetName]), [["running", 2, "Dresses"], ["running", 3, ""]], "the list says what is running and on how many products");
      await admin("DELETE", `/api/sales/${dressSale._id}`);
      same(inOrder(await shopPrices()), { dress: [1600, null, 2000], gown: 5000, bag: 1200 }, "after the larger one is deleted, the other one is left");

      // What shoppers and the owner may see.
      const { product: seen } = await must<{ product: ShopProduct }>("GET", "/api/products/slug/dress");
      same("sale" in seen, false, "shoppers do not get the kept prices");
      const { product: seenByOwner } = await admin<{ product: ShopProduct & { sale: { name: string; discountPrice: number | null } } }>("GET", `/api/products/${bag!.id}`);
      same([seenByOwner.sale.name, seenByOwner.sale.discountPrice, seenByOwner.discountPrice], ["Eid sale", 1400, 1200], "the owner gets both");

      // The bag and checkout, before and after a price change.
      const guest = await must<{ cart: { items: Array<{ price: number }>; subtotal: number }; guestToken: string }>("POST", "/api/cart", { product: bag!.id, quantity: 2 });
      const asGuest = { Authorization: `Bearer ${guest.guestToken}` };
      const bagPrices = async () => {
        const { cart } = await must<{ cart: { items: Array<{ price: number }>; subtotal: number } }>("GET", "/api/cart", undefined, asGuest);
        const summary = await must<{ subtotal: number }>("POST", "/api/checkout/summary", {}, asGuest);
        return [cart.items[0]!.price, cart.subtotal, summary.subtotal];
      };
      same(await bagPrices(), [1200, 2400, 2400], "the bag and checkout ask the sale price");
      await admin("PATCH", `/api/sales/${sale._id}`, { percent: 50 });
      same(await bagPrices(), [750, 1500, 1500], "both follow when the sale changes");

      // The owner works on products while the sale runs.
      await admin("PATCH", `/api/products/${dress!.id}`, { description: "New text", price: 2200 });
      same(inOrder(await shopPrices()), { dress: [1100, null, 1250], gown: 4999, bag: 750 }, "a new price gets the same percent off");
      await admin("PATCH", `/api/products/${bag!.id}`, { discountPrice: 700 });
      same((await shopPrices()).bag, 700, "a lower price typed during the sale counts at once");
      await admin("PATCH", `/api/products/${bag!.id}`, { discountPrice: 1450 });
      const { product: added } = await admin<{ product: ShopProduct & { _id: string } }>("POST", "/api/products", { name: "New Clutch", slug: "new-clutch", category: bags!.id, price: 900, stock: 2, sku: `SALE-CLUTCH-${stamp}` });
      same([added.discountPrice, (await shopPrices())["new-clutch"]], [450, 450], "a product added during the sale is in it");

      // Many people buy while the prices change: no piece may get lost.
      const buying = Promise.all(Array.from({ length: 12 }, () => ProductModel.updateOne({ _id: dress!._id, "variants.id": "dress-l" }, { $inc: { stock: -1, "variants.$.stock": -1 } })));
      await Promise.all([buying, admin("PATCH", `/api/sales/${sale._id}`, { percent: 30 }), applySales(), applySales()]);
      await applySales();
      const sold = await ProductModel.findById(dress!._id).lean();
      same([sold!.stock, sold!.variants.map((each) => each.stock), (await shopPrices()).dress], [-2, [5, -7], [1540, null, 1750]], "stock and prices are both right when they change at the same moment");

      // A collection, whose products change.
      await admin("PATCH", `/api/sales/${sale._id}`, { isActive: false });
      same(inOrder(await shopPrices()), { dress: [null, null, null], gown: 5000, bag: 1450 }, "switched off, every price is the owner's again");
      const collection = await CollectionModel.create({ name: "Picks", slug: "picks", sourceType: "manual", linkedProducts: [bag!._id], ...by });
      await admin("PATCH", `/api/sales/${sale._id}`, { isActive: true, scope: "collection", target: collection.id });
      same(inOrder(await shopPrices()), { dress: [null, null, null], gown: 5000, bag: 1050 }, "a sale on a collection only changes its products");
      await admin("PATCH", `/api/collections/${collection.id}`, { linkedProducts: [gown!.id] });
      same(inOrder(await shopPrices()), { dress: [null, null, null], gown: 5000, bag: 1450 }, "a product taken out of the collection leaves the sale");

      // A collection by price. The sale makes the bag cheaper than the collection allows, and it must stay in.
      await CollectionModel.updateOne({ _id: collection._id }, { sourceType: "latest", linkedProducts: [], minPrice: 1400, maxPrice: 1500 });
      await applySales();
      await applySales();
      same(inOrder(await shopPrices()), { dress: [null, null, null], gown: 5000, bag: 1050 }, "a collection by price goes by the owner's own prices, so its products stay in the sale");

      // By the dates. The clock of any running API may do this first, which is fine.
      await admin("PATCH", `/api/sales/${sale._id}`, { scope: "all", startDate: new Date(Date.now() + 3 * dayMs).toISOString().slice(0, 10), endDate: new Date(Date.now() + 5 * dayMs).toISOString().slice(0, 10) });
      same((await shopPrices()).bag, 1450, "a sale of next week has not started");
      await SaleModel.updateOne({ _id: sale._id }, { startDate: new Date(Date.now() - 1000) });
      await runDueSales();
      const [running] = (await must<{ items: ShopProduct[] }>("GET", `/api/products?limit=1&sort=name-asc&nocache=${stamp}`)).items;
      same([running!.discountPrice, Boolean(running!.saleEndsAt)], [1050, true], "it starts by itself, and tells shoppers its last day");
      await SaleModel.updateOne({ _id: sale._id }, { endDate: new Date(Date.now() - 500) });
      await runDueSales();
      const left = await ProductModel.find().select("+sale").lean();
      same([left.filter((each) => each.sale || each.saleEndsAt).length, left.map((each) => [each.slug, each.discountPrice]).sort()], [0, [["bag", 1450], ["dress", null], ["gown", 5000], ["new-clutch", null]]], "it ends by itself and leaves nothing behind");
      same((await SaleModel.findById(sale._id).lean())!.isApplied, false, "the clock knows that it is done");

      // What cannot be done.
      const refused = async (body: unknown) => (await send("POST", "/api/sales", body, asOwner)).status;
      const onSale = await CollectionModel.create({ name: "On sale", slug: "on-sale", sourceType: "sale", ...by });
      same(await Promise.all([refused({ name: "Too much", percent: 95 }), refused({ name: "No target", percent: 10, scope: "category" }), refused({ name: "Circle", percent: 10, scope: "collection", target: onSale.id }), refused({ name: "Backwards", percent: 10, startDate: "2026-12-31", endDate: "2026-12-01" })]), [400, 400, 400, 400], "impossible sales are refused");
      same((await send("GET", "/api/sales")).status, 401, "shoppers cannot see the list of sales");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    logger.error("verify-sales failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
