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
import { getAnalyticsKpis, getAnalyticsTrend, getOnboardingStatus } from "../services/analytics.service.js";
import { getPublicHeroSection } from "../services/heroSection.service.js";
import { getOrderSummary } from "../services/order.service.js";
import { getLiveSets } from "../services/offer.service.js";
import { listSales } from "../services/sale.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import type { StoreTypeId } from "../models/settings.model.js";
import { getStoreSettings } from "../services/settings.service.js";
import { listActivePageSections } from "../services/pageSection.service.js";
import { shopKits } from "../shopKits/index.js";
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

    const made: unknown[] = [];
    const passwords = new Set<string>();
    const types = Object.keys(shopKits) as StoreTypeId[];
    // One address for all of them, one after another, as when the command runs again and again.
    for (const type of types) {
      const kit = shopKits[type]!;
      const shop = await makeDemoShop(slug, "Verify Demo", type);
      const store = (await StoreModel.findOne({ slug }))!;
      made.push(store._id);
      passwords.add(shop.password);
      check(shop.products === kit.products.length && shop.orders > 25, `${type}: a full shop is made (${shop.products} products, ${shop.orders} orders)`);
      await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
        const [{ hero }, sales, orders, setup, settings, home] = await Promise.all([getPublicHeroSection("home"), listSales(), getOrderSummary(), getOnboardingStatus(), getStoreSettings(), listActivePageSections({ pageKey: "home" })]);
        check(settings.storeType === type && settings.storeLook === kit.look && settings.storeName === "Verify Demo", `${type}: it has the words and the look of its trade`);
        check(Boolean(hero?.textOverImage ?? hero?.split), `${type}: its hero is published`);
        check(sales[0]?.status === "running" && sales[0].productCount === kit.demo.sale.collection.products.length, `${type}: its sale is running`);
        const [set] = await getLiveSets();
        check(set?.products.length === 2 && settings.giftsEnabled === true, `${type}: it has a set for a lower price, and sends gifts`);
        const saleRow = home.sections.find((section) => section.dataSource === "sale_products");
        check(!saleRow || saleRow.linkedProducts.length === kit.demo.sale.collection.products.length, `${type}: the sale row shows what is cheaper, and nothing else`);
        check(home.sections.length === kit.home.length, `${type}: its home page has all parts`);
        check(orders.totalOrders === shop.orders && orders.deliveredRevenue > 10000, `${type}: its orders are counted, and there is money in the dashboard`);
        const [numbers, chart] = await Promise.all([getAnalyticsKpis({ range: "last_30_days" }), getAnalyticsTrend({ range: "last_30_days" })]);
        const drawn = (key: "orders" | "revenue") => Math.round(chart.points.reduce((total, point) => total + point[key], 0));
        check(numbers.metrics.orders.current > 0 && drawn("orders") === numbers.metrics.orders.current && Math.abs(drawn("revenue") - numbers.metrics.revenue.current) < 2, `${type}: the chart shows the same orders and sales as the numbers above it`);
        check(setup.steps.filter((step) => ["true-offers", "delivery-promise"].includes(step.id)).every((step) => step.done), `${type}: its messages promise only what is true`);
      });
      check(await removeDemoShop(slug), `${type}: it can be removed`);
    }
    check(passwords.size === types.length, "each one has a new password");
    const left = await Promise.all(made.map(recordsOf));
    check(left.every((records) => sum(records) === 0) && !(await StoreModel.exists({ slug })), "nothing of the demo shops is left");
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
