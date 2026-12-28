/**
 * Checks the product list: one change for many products, prices that go up while a sale runs, and the
 * order "cheapest first" with products on sale in it. Another store's products are never touched.
 *
 *   pnpm --filter @shoppilot/api run verify several-products
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { ProductModel } from "../models/product.model.js";
import { SaleModel } from "../models/sale.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getCollectionBySlugWithProducts, listCollections } from "../services/collection.service.js";
import { listProducts } from "../services/product.service.js";
import { applySales } from "../services/sale.service.js";
import { changeSeveralProducts, deleteSeveralProducts } from "../services/severalProducts.service.js";
import { getCollectionBySlugSchema, listCollectionsSchema } from "../validators/collection.validation.js";
import { listProductsSchema } from "../validators/product.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [store, other] = await StoreModel.create([
    { name: "Verify Several", slug: `verify-several-${stamp}`, status: "active" },
    { name: "Verify Other", slug: `verify-several-other-${stamp}`, status: "active" }
  ]);
  const inside = <T>(shop: typeof store, work: () => Promise<T>) => tenantContextStorage.run({ storeId: shop!.id, role: null, userId: null, isPlatformAdmin: false }, work);
  const makeShop = async (shop: typeof store, name: string) => {
    const user = await UserModel.create({ name: "Owner", email: `verify-${name}-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "store_admin", staffTier: "owner", storeId: shop!._id });
    const by = { createdBy: user._id, updatedBy: user._id };
    const [clothes, bags] = await CategoryModel.create([{ name: "Clothes", slug: "clothes", ...by }, { name: "Bags", slug: "bags", ...by }]);
    return { user, by, clothes: clothes!, bags: bags! };
  };

  try {
    const foreign = await inside(other, async () => {
      const { by, clothes } = await makeShop(other, "other");
      return ProductModel.create({ name: "Foreign", slug: "foreign", category: clothes._id, price: 500, stock: 1, sku: `F-${stamp}`, ...by });
    });

    await inside(store, async () => {
      const { user, by, clothes, bags } = await makeShop(store, "several");
      // All made at the same moment, as an import does.
      const createdAt = new Date();
      const product = (name: string, price: number, more: object = {}) => ({ name, slug: name.toLowerCase(), category: clothes._id, price, stock: 5, sku: `${name}-${stamp}`, createdAt, ...by, ...more });
      const size = (id: string, more: object = {}) => ({ id, title: id, optionSignature: `size:${id}`, stock: 5, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: id }], ...more });
      const [dress, coat, scarf, bag] = await ProductModel.create([
        product("Dress", 5000, { discountPrice: 900, tags: ["pick"] }),
        product("Coat", 8000, { tags: ["pick"] }),
        product("Scarf", 1000, { tags: ["pick"] }),
        product("Bag", 2000, { category: bags._id, tags: ["pick"], variants: [size("small"), size("large", { price: 3000, discountPrice: 2500 })] })
      ]);
      const ids = [dress!.id, coat!.id, scarf!.id, bag!.id] as string[];
      const names = async (query: Record<string, string>) => (await listProducts(listProductsSchema.parse({ query }).query)).items.map(({ name }) => name).join();
      const prices = async (id: string) => {
        const now = (await ProductModel.findById(id))!;
        return [now.price, now.discountPrice, ...now.variants.map((variant) => [variant.price, variant.discountPrice])];
      };

      same(await names({ sort: "price-asc" }), "Dress,Scarf,Bag,Coat", "cheapest first counts what shoppers pay, also for a product on sale");
      same(await names({ sort: "price-desc" }), "Coat,Bag,Scarf,Dress", "and the other way round");
      same(await names({ sort: "price-asc", category: clothes.id, maxPrice: "1000" }), "Dress,Scarf", "together with a category and a highest price");
      const pages = await Promise.all(["1", "2", "3", "4"].map((page) => names({ sort: "newest", limit: "1", page })));
      same(pages.sort().join(), "Bag,Coat,Dress,Scarf", "products made at the same moment are on one page each");
      await CollectionModel.create({ name: "Picks", slug: "picks", sourceType: "tag", productTags: ["pick"], isActive: true, ...by });
      const collection = await getCollectionBySlugWithProducts("picks", getCollectionBySlugSchema.parse({ params: { slug: "picks" }, query: { sort: "price-asc" } }).query);
      same(collection.products.map(({ name }) => name).join(), "Dress,Scarf,Bag,Coat", "a collection has the same order");

      await CollectionModel.updateOne({ slug: "picks" }, { sourceType: "manual", linkedProducts: [scarf!._id, coat!._id, dress!._id, bag!._id] });
      const picked = async (query: Record<string, string>) => (await getCollectionBySlugWithProducts("picks", getCollectionBySlugSchema.parse({ params: { slug: "picks" }, query }).query)).products.map(({ name }) => name).join();
      same([await picked({}), await picked({ limit: "3", page: "2" }), await picked({ sort: "price-asc" })], ["Scarf,Coat,Dress,Bag", "Bag", "Dress,Scarf,Bag,Coat"], "products chosen by hand stand in the owner's order, until a shopper asks for another one");
      const listed = async (isForStaff: boolean) => (await listCollections(listCollectionsSchema.parse({ query: {} }).query, isForStaff)).collections[0] as { productCount?: number };
      same([(await listed(true)).productCount, (await listed(false)).productCount], [4, undefined], "only the shop's own list counts the products");

      same(await changeSeveralProducts({ ids: [...ids, foreign.id], change: { isActive: false } }, user.id), { changed: 4 }, "several products are hidden at once, and only this store's own");
      await changeSeveralProducts({ ids, change: { isActive: true } }, user.id);
      await changeSeveralProducts({ ids: ids.slice(0, 2), change: { isFeatured: true } }, user.id);
      same([await ProductModel.countDocuments({ isActive: true }), await ProductModel.countDocuments({ isFeatured: true })], [4, 2], "and shown and featured again");

      await SaleModel.create({ name: "Bags week", percent: 50, scope: "category", target: bags._id, isActive: true, ...by });
      await applySales();
      same(await prices(bag!.id), [2000, 1000, [null, null], [3000, 1500]], "a sale on bags runs");
      await changeSeveralProducts({ ids: [scarf!.id], change: { category: bags.id } }, user.id);
      same(await prices(scarf!.id), [1000, 500], "a product that moves to this category comes into the sale");

      await changeSeveralProducts({ ids: [...ids, foreign.id], change: { pricePercent: 10 } }, user.id);
      same(await Promise.all(ids.map(prices)), [[5500, 990], [8800, null], [1100, 550], [2200, 1100, [null, null], [3300, 1650]]], "all prices go up by 10%, and the sale goes with them");
      await Promise.all([10, 10].map((pricePercent) => changeSeveralProducts({ ids: [coat!.id], change: { pricePercent } }, user.id)));
      same(await prices(coat!.id), [10648, null], "two people who raise the same price at once both get what they asked for");
      await SaleModel.updateMany({}, { isActive: false });
      await applySales();
      same(await prices(bag!.id), [2200, null, [null, null], [3300, 2750]], "after the sale the owner's own prices are back, 10% higher");

      const refused = await changeSeveralProducts({ ids: [foreign.id], change: { pricePercent: 50 } }, user.id).then(() => "", (error: Error) => error.message);
      same(refused, "These products are not there any more", "somebody else's product cannot be changed");
      same(await deleteSeveralProducts([dress!.id, coat!.id, foreign.id]), { deleted: 2 }, "several are deleted at once");
      same(await names({ sort: "name-asc" }), "Bag,Scarf", "and the others stay");
    });

    // Awaited in here: a query only starts when somebody waits for it, and out there no shop is chosen.
    const untouched = await inside(other, async () => await ProductModel.findById(foreign._id));
    same([untouched?.price, untouched?.isActive], [500, true], "the other store's product is exactly as it was");
  } finally {
    await Promise.all([removeTestStore(store!), removeTestStore(other!)]);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
