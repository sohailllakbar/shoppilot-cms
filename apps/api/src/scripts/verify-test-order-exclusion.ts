/**
 * Confirms source:"test" orders are excluded from every Dashboard/Analytics
 * aggregate (F07), and that a normal source:"storefront" order still counts
 * normally — creates one of each in a disposable store, checks the before/
 * after deltas, then cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-test-order-exclusion.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { StoreModel } from "../models/store.model.js";
import { getDashboardOverview, getOrderAnalytics, getRecentActivity } from "../services/analytics.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Test-Order Exclusion", slug: `verify-test-order-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const orderShape = (source: "storefront" | "test") => ({
        customerName: "Verify Customer",
        customerEmail: "verify@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "123 Verify Street",
        items: [{ product: store._id, name: "Verify Item", price: 1000, quantity: 1, total: 1000 }],
        subtotal: 1000,
        deliveryFee: 0,
        discount: 0,
        totalAmount: 1000,
        paymentMethod: "cash_on_delivery" as const,
        paymentStatus: "unpaid" as const,
        status: "pending" as const,
        source
      });

      const before = await getDashboardOverview();

      await OrderModel.create(orderShape("test"));
      const afterTestOrder = await getDashboardOverview();
      assert(afterTestOrder.overview.totalOrders === before.overview.totalOrders, "a source:test order does not change totalOrders");
      assert(afterTestOrder.overview.pendingOrders === before.overview.pendingOrders, "a source:test order does not change pendingOrders");

      const orderAnalyticsAfterTest = await getOrderAnalytics();
      assert(orderAnalyticsAfterTest.totalOrders === before.overview.totalOrders, "getOrderAnalytics also excludes the test order");

      const activityAfterTest = await getRecentActivity({ limit: 5 });
      assert(!activityAfterTest.recentOrders.some((order) => (order as { source?: string }).source === "test"), "recent-activity never surfaces a test order");

      await OrderModel.create(orderShape("storefront"));
      const afterRealOrder = await getDashboardOverview();
      assert(afterRealOrder.overview.totalOrders === before.overview.totalOrders + 1, "a source:storefront order DOES count normally");
      assert(afterRealOrder.overview.pendingOrders === before.overview.pendingOrders + 1, "a source:storefront order DOES count toward pendingOrders");
    });
  } finally {
    await OrderModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-test-order-exclusion failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
