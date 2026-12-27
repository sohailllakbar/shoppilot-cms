/**
 * Opens a new shop the way the platform admin does, and checks that it is finished, that nobody can order
 * the samples, that the samples leave without touching the owner's own products, and that a shop that
 * fails halfway leaves nothing behind.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-open-shop.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AuditLogModel } from "../models/auditLog.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getOnboardingStatus } from "../services/analytics.service.js";
import { openShop } from "../services/openShop.service.js";
import { listActivePageSections } from "../services/pageSection.service.js";
import { getPlanUsage } from "../services/plan-limit.service.js";
import { listProducts, updateProduct } from "../services/product.service.js";
import { removeSampleProducts } from "../services/sampleProducts.service.js";
import { getProductFeed, getSeoPage } from "../services/seo.service.js";
import { getStoreSettings, updateStoreSettings } from "../services/settings.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { shopKits } from "../shopKits/index.js";
import { openShopSchema } from "../validators/store.validation.js";
import { listProductsSchema } from "../validators/product.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};
const refusal = (task: Promise<unknown>) => task.then(() => "", (error: Error) => error.message);

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const slug = `verify-open-${stamp}`;
  const platformAdmin = await UserModel.create({ name: "Verify Platform", email: `verify-open-platform-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "platform_admin" });
  const actor = { userId: platformAdmin.id };
  const wish = (changes: object = {}) =>
    openShopSchema.parse({
      body: { type: "home", look: "fine", primaryColor: "#17392f", secondaryColor: "#927034", name: "Verify Open", slug, country: "United Kingdom", phone: "+44 20 7946 0000", email: "", owner: { name: "Verify Owner", email: `verify-open-${stamp}@example.invalid` }, ...changes }
    }).body;
  const kit = shopKits.home;

  try {
    const { store, owner } = await openShop(wish(), actor);
    check(store.status === "active" && owner.password.length >= 12, "the shop is there, with a password for its owner");
    check(Boolean(await UserModel.exists({ email: owner.email, storeId: store._id, staffTier: "owner" }).setOptions({ skipTenantScope: true })), "its owner can sign in");
    check((await refusal(openShop(wish({ owner: { name: "Other", email: `verify-open-other-${stamp}@example.invalid` } }), actor))).includes("is taken"), "the same address cannot be used twice");
    check((await refusal(openShop(wish({ slug: `${slug}-b` }), actor))).includes("already signs in"), "the same owner email cannot be used twice");
    check(!(await StoreModel.exists({ slug: `${slug}-b` })), "a refused shop is not made at all");

    // The name is checked by the form. Without that check it fails late, when the shop is already full.
    const broken = { ...wish({ slug: `${slug}-c` }), owner: { name: "", email: `verify-open-c-${stamp}@example.invalid` } };
    check(Boolean(await refusal(openShop(broken, actor))), "a shop whose owner cannot be saved is an error");
    const log = await AuditLogModel.findOne({ storeSlug: `${slug}-c`, action: "store.deleted" });
    check(!(await StoreModel.exists({ slug: `${slug}-c` })) && Boolean(log), "it is taken away again, and the log says so");
    const left = await Promise.all(tenantScopedModels.map((model) => model.collection.countDocuments({ storeId: log!.storeId })));
    check(left.every((count) => count === 0), "nothing of it stays behind");

    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const settings = await getStoreSettings();
      check(settings!.storeName === "Verify Open" && settings!.storeLook === "fine" && settings!.primaryColor === "#17392f" && settings!.storeType === "home", "it has its own name, and the chosen look and colours");
      check(settings!.currency === "GBP" && settings!.currencySymbol === "£" && settings!.freeDeliveryThreshold === 50, "it sells in the money of its country");
      const dear = await ProductModel.findOne().sort({ price: -1 });
      check(dear!.price < 200, `its prices make sense there (the highest is £${dear!.price})`);
      check((await listActivePageSections({ pageKey: "home" })).sections.length === kit.home.length, "its home page has all parts");

      check((await getPlanUsage(store.id)).products.used === 0, "samples take no place from the plan");
      check((await getSeoPage("/")).noindex === true && (await getProductFeed()).products.length === 0, "Google does not learn the samples");
      check((await refusal(updateStoreSettings({ isStoreActive: true }, owner.email && platformAdmin.id))).includes("sample products"), "ordering cannot be switched on while there are samples");
      const before = await getOnboardingStatus();
      const isDone = (status: typeof before, id: string) => status.steps.find((step) => step.id === id)!.done;
      check(!isDone(before, "sample-products") && !isDone(before, "add-product") && !isDone(before, "store-open") && isDone(before, "empty-shelves"), "the setup list says what to do");

      const { items } = await listProducts(listProductsSchema.parse({ query: { limit: "50" } }).query, { forTeam: true });
      check(items.every((item) => (item as { isSample?: boolean }).isSample === true), "the team sees which products are samples");
      const shown = await listProducts(listProductsSchema.parse({ query: { limit: "50" } }).query);
      check(shown.items.every((item) => !("isSample" in JSON.parse(JSON.stringify(item)))), "shoppers do not");

      const look = kit.home.find((section) => section.type === "shop_look")!;
      const mine = await ProductModel.findOne({ name: look.linkedProducts![0]! });
      await updateProduct(mine!.id, { isFeatured: true }, actor);
      check(Boolean(await ProductModel.exists({ _id: mine!._id, isSample: true })), "a sample that is only marked stays a sample");
      await updateProduct(mine!.id, { name: "My own thing", price: 12 }, actor);

      const { removed } = await removeSampleProducts();
      check(removed === kit.products.length - 1 && (await ProductModel.countDocuments()) === 1, "all samples leave with one button, and the product the owner has worked on stays");
      const home = (await listActivePageSections({ pageKey: "home" })).sections.find((section) => section.type === "shop_look");
      check(home?.linkedProducts.length === 1 && (home.settings as { points: unknown[] }).points.length === 1, "the photo with dots keeps only the dot of that product");
      check((await CollectionModel.find()).every(({ linkedProducts }) => linkedProducts.every((id) => String(id) === mine!.id)), "no collection remembers a sample");
      check((await removeSampleProducts()).removed === 0, "pressing the button again does nothing");

      const after = await getOnboardingStatus();
      check(isDone(after, "sample-products") && isDone(after, "add-product") && !isDone(after, "empty-shelves"), "the setup list now names the empty places");
      await updateStoreSettings({ isStoreActive: true }, platformAdmin.id);
      check(isDone(await getOnboardingStatus(), "store-open") && (await getSeoPage("/")).noindex === false, "now it opens, and Google may read it");
    });
  } finally {
    for (const store of await StoreModel.find({ slug: new RegExp(`^${slug}`) })) await removeTestStore(store);
    await Promise.all([UserModel.deleteOne({ _id: platformAdmin._id }).setOptions({ skipTenantScope: true }), AuditLogModel.deleteMany({ storeSlug: new RegExp(`^${slug}`) })]);
  }
};

run()
  .then(() => console.log("A new shop opens as it should."))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
