/**
 * A ready-made design for a shop that is already there, over real HTTP: it leads only to what the shop has,
 * leaves products, orders and customers alone, and going back brings every single record back as it was.
 * Works in its own temporary store and removes it afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify designs
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { DesignBackupModel } from "../models/designBackup.model.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { OrderModel } from "../models/order.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { getHeroSection } from "../services/heroSection.service.js";
import { getStoreSettings } from "../services/settings.service.js";
import { shopKits } from "../shopKits/index.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Designs", slug: `verify-designs-${stamp}`, status: "active" });
  const { slug: storeSlug, _id: storeId } = store;

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-designs-${stamp}@example.invalid`, password: `Designs-${stamp}`, role: "store_admin", staffTier: "owner", storeId });
      const token = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      await Promise.all([getStoreSettings(), getHeroSection("home")]);

      // A shop with things of its own, some of them at the very addresses that the samples need.
      const kit = shopKits.jewellery;
      const taken = { category: kit.categories[0]!.name, product: kit.products[0]!.name, page: kit.pages[0]! };
      const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const [mine, lamps] = await CategoryModel.create([{ name: taken.category, slug: slugOf(taken.category), image: "https://example.com/a.jpg", ...by }, { name: "Lamps", slug: "lamps", image: "https://example.com/b.jpg", sortOrder: 1, ...by }, { name: "Old things", slug: "old-things", isActive: false, ...by }]);
      const [own] = await ProductModel.create([
        { name: taken.product, slug: slugOf(taken.product), category: mine!._id, price: 1000, stock: 3, sku: "OWN-1", ...by },
        { name: "Reading lamp", slug: "reading-lamp", category: lamps!._id, price: 900, discountPrice: 700, stock: 3, sku: "OWN-2", ...by },
        { name: "Hidden lamp", slug: "hidden-lamp", category: lamps!._id, price: 900, stock: 3, sku: "OWN-3", isActive: false, ...by }
      ]);
      await Promise.all([
        CollectionModel.create({ name: "Bright", slug: "bright", image: "https://example.com/c.jpg", linkedProducts: [own!._id], ...by }),
        PageModel.create({ title: "Our own words", slug: taken.page.slug, content: "Ours", status: "published", ...by }),
        PageSectionModel.create([{ type: "product_grid", pageKey: "home", title: "My old row", dataSource: "latest_products", sortOrder: 5, ...by }, { type: "content", pageKey: "about", title: "Another page", dataSource: "manual", sortOrder: 5, ...by }]),
        NavigationItemModel.create({ label: "My old link", location: "header", linkType: "custom", linkValue: "/products", ...by }),
        OrderModel.collection.insertOne({ storeId, orderNumber: `VERIFY-${stamp}`, items: [{ product: own!._id, name: own!.name, quantity: 1 }], total: 1000, createdAt: new Date() } as never)
      ]);

      /** Every record of the shop, as the database has it. */
      const everything = async () => {
        const lists = await Promise.all(tenantScopedModels.filter((model) => model.modelName !== "DesignBackup").map(async (model) => [model.modelName, await model.collection.find({ storeId }).sort({ _id: 1 }).toArray()] as const));
        return Object.fromEntries(lists.map(([name, rows]) => [name, rows.map((row) => JSON.stringify(name === "Settings" ? { ...row, updatedAt: null } : row, (_key, value) => (value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value)))]));
      };
      const differences = (one: Record<string, string[]>, two: Record<string, string[]>) => Object.keys(one).filter((name) => JSON.stringify(one[name]) !== JSON.stringify(two[name]));
      const send = async <T>(method: string, path: string, body?: unknown, by?: string) => {
        const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": storeSlug, ...(by ? { Authorization: `Bearer ${by}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        return { status: response.status, data: ((await response.json()) as { data?: T }).data as T };
      };
      const choose = (type: string, mode?: string) => send<{ claims: unknown[] }>("POST", "/api/designs", { type, mode }, token);
      const back = () => send("POST", "/api/designs/back", undefined, token);
      type Home = { sections: Array<{ type: string; settings?: { items?: Array<{ link?: { type: string; value: string } }> }; linkedProducts: unknown[] }> };
      const home = async () => (await send<Home>("GET", "/api/page-sections/active?pageKey=home")).data.sections;
      type Menu = { navigationItems: Array<{ label: string }> };
      const menu = async () => (await send<Menu>("GET", "/api/navigation/active?location=header")).data.navigationItems.map(({ label }) => label);
      const products = async () => (await send<{ items: Array<{ name: string }> }>("GET", "/api/products?limit=50")).data.items.map(({ name }) => name).sort();

      const before = await everything();
      same([(await send("POST", "/api/designs", { type: "jewellery" })).status, (await send("POST", "/api/designs/back")).status, (await choose("cars")).status, (await back()).status], [401, 401, 400, 404], "only the team may do it, only with a design that exists, and only back to something");

      const { data: tryIt } = await send<{ token: string }>("POST", "/api/designs/try", { type: "perfume", mode: "samples" }, token);
      type Tried = { dress: { storeType: string }; hero: unknown; sections: unknown[]; shop: { products: unknown[] } | null };
      const tried = await send<Tried>("GET", `/api/designs/try/${tryIt.token}`);
      same([tried.data.dress.storeType, Boolean(tried.data.hero), tried.data.sections.length, tried.data.shop!.products.length], ["perfume", true, shopKits.perfume.home.length, shopKits.perfume.products.length], "a design can be looked at with its samples");
      same((await send("GET", "/api/settings", undefined, tryIt.token)).status !== 200 || (await send("GET", "/api/designs", undefined, tryIt.token)).status, 401, "the link to look at it is no sign-in");
      same(differences(before, await everything()), [], "looking changes nothing");

      const chosen = await choose("jewellery");
      same([chosen.status, chosen.data.claims.length > 3], [200, true], "the owner puts on the design for jewellery");
      const worn = await everything();
      const untouched = ["Product", "Category", "Collection", "Order", "User"];
      same(differences(before, worn).filter((name) => untouched.includes(name)), [], "products, categories, collections, orders and people are untouched");
      same(await menu(), ["New in", taken.category, "Lamps", "Sale"], "the menu leads to the shop's own categories");
      const links = (await home()).flatMap(({ settings }) => settings?.items ?? []).flatMap(({ link }) => (link?.type === "category" ? [link.value] : []));
      same(links.filter((slug) => ![slugOf(taken.category), "lamps"].includes(slug)), [], "no link of the home page leads to a category that is not there");
      same([(await PageModel.findOne({ slug: taken.page.slug }))!.title, await PageModel.countDocuments()], ["Our own words", kit.pages.length], "the owner's own page keeps its words, and the missing ones came");
      same((await PageSectionModel.find({ pageKey: "about" })).length, 1, "other pages keep their parts");
      const hero = (await HeroSectionModel.findOne({ pageKey: "home" }))!;
      same([hero.heroStyle, hero.isEnabled], [kit.hero({ corner: 0, ...kit.colours }).style === "split" ? "split_layout" : "background_image", true], "the hero is the one of the design");

      const second = await choose("home");
      same([second.status, await DesignBackupModel.countDocuments()], [200, 2], "another design can follow");
      same([(await back()).status, differences(worn, await everything())], [200, []], "back once: the first design again, record by record");
      same([(await back()).status, differences(before, await everything())], [200, []], "back twice: the shop as it was, record by record");

      same((await choose("jewellery", "samples")).status, 200, "the whole sample shop is put on");
      same(await products(), kit.products.map(({ name }) => name).sort(), "shoppers see the samples, and none of the owner's products");
      const [ownProduct, order] = await Promise.all([ProductModel.findById(own!._id), OrderModel.countDocuments()]);
      same([ownProduct!.isActive, ownProduct!.price, order], [false, 1000, 1], "the owner's products rest, and nothing of them is lost");
      const edited = await ProductModel.findOne({ isSample: true, slug: slugOf(taken.product) });
      same((await send("PATCH", `/api/products/${edited!.id}`, { name: "Mine now", price: 1234 }, token)).status, 200, "the owner makes one sample their own");
      same((await choose("skincare", "samples")).status, 200, "from one sample shop to the next");
      same([await ProductModel.countDocuments({ isSample: true }), await DesignBackupModel.countDocuments()], [shopKits.skincare.products.length, 1], "the samples of the first one are gone");
      same((await back()).status, 200, "and back");
      const kept = (await ProductModel.findOne({ name: "Mine now" }))!;
      same([kept.price, await ProductModel.countDocuments()], [1234, 4], "the sample that the owner worked on stays, beside the owner's own products");
      await ProductModel.deleteOne({ _id: kept._id });
      // It keeps its category and its collections, because it stands in them.
      await Promise.all([CategoryModel.deleteMany({ _id: kept.category }), CollectionModel.deleteMany({ linkedProducts: kept._id }), tenantScopedModels.find((model) => model.modelName === "Inventory")?.deleteMany({ product: kept._id })]);
      const last = await everything();
      same(differences(before, last).filter((name) => name !== "Notification" && name !== "Inventory"), [], "apart from that, the shop is as it was, record by record");

      same([(await choose("shoes", "samples")).status, (await send<{ removed: number }>("DELETE", "/api/products/samples", undefined, token)).data.removed], [200, shopKits.shoes.products.length], "the owner takes the samples away");
      same(await products(), [taken.product, "Reading lamp"].sort(), "their own products are shown again, without the one that was hidden before");
      same([(await back()).status, differences(before, await everything()).filter((name) => name !== "Notification")], [200, []], "and there still is a way back");

      const [one, two] = await Promise.all([choose("jewellery"), choose("jewellery")]);
      same([one!.status, two!.status].sort(), [200, 409], "two quick clicks put it on once");
      for (const type of ["shoes", "home", "perfume", "other", "haircare"]) await choose(type);
      same(await DesignBackupModel.countDocuments(), 5, "five earlier designs are kept");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .then(() => console.log("A ready-made design can be put on, and taken off again."))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
