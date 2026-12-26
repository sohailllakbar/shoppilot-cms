/**
 * Checks the demo-shop command: it makes a full shop, makes a fresh one the second time, removes it
 * completely, and never touches the shop next to it, not even when it is pointed at that shop.
 *
 *   pnpm --filter @shoppilot/api run verify demo-shop
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getOnboardingStatus } from "../services/analytics.service.js";
import { getPublicHeroSection } from "../services/heroSection.service.js";
import { getOrderSummary } from "../services/order.service.js";
import { listSales } from "../services/sale.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { makeDemoShop, removeDemoShop } from "./demoShop.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};

/** Everything that belongs to a store, counted per kind. */
const recordsOf = async (storeId: unknown) => (await Promise.all(tenantScopedModels.map((model) => model.collection.countDocuments({ storeId })))).join(",");
const sum = (records: string) => records.split(",").reduce((total, count) => total + Number(count), 0);

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const slug = `demo-${stamp}`;
  const neighbour = await StoreModel.create({ name: "Verify Demo Neighbour", slug: `verify-demo-neighbour-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: neighbour.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Neighbour", email: `neighbour-${stamp}@example.invalid`, password: `Neighbour-${stamp}`, role: "store_admin", staffTier: "owner", storeId: neighbour._id });
      await CategoryModel.create({ name: "Women", slug: "women", createdBy: owner._id, updatedBy: owner._id });
    });
    const before = await recordsOf(neighbour._id);

    const refused = await removeDemoShop(neighbour.slug).then(() => "", (error: Error) => error.message);
    check(refused.includes("is a real shop") && (await recordsOf(neighbour._id)) === before, "the command refuses a real shop and changes nothing in it");

    const shop = await makeDemoShop(slug, "Verify Demo");
    const store = (await StoreModel.findOne({ slug }))!;
    check(shop.products > 15 && shop.orders > 25, `a full shop is made (${shop.products} products, ${shop.orders} orders)`);
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const [hero, sales, orders, setup] = await Promise.all([getPublicHeroSection("home"), listSales(), getOrderSummary(), getOnboardingStatus()]);
      check(Boolean(hero.hero?.textOverImage), "its hero is published");
      check(sales[0]?.status === "running" && sales[0].productCount === 6, "its sale is running");
      check(orders.totalOrders === shop.orders && orders.deliveredRevenue > 100000, "its orders are counted, and there is money in the dashboard");
      check(setup.steps.filter((step) => ["true-offers", "delivery-promise"].includes(step.id)).every((step) => step.done), "its messages promise only what is true");
    });

    check(await removeDemoShop(slug), "it can be removed");
    const second = await makeDemoShop(slug, "Verify Demo");
    check(second.password !== shop.password, "a fresh one has a new password");
    const again = (await StoreModel.findOne({ slug }))!;
    check(await removeDemoShop(slug), "and can be removed too");
    check(sum(await recordsOf(store._id)) + sum(await recordsOf(again._id)) === 0 && !(await StoreModel.exists({ slug })), "nothing of the demo shops is left");
    check((await recordsOf(neighbour._id)) === before, "the shop next to it still has everything");
  } finally {
    await removeDemoShop(slug);
    await removeTestStore(neighbour);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
