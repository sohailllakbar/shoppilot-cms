/**
 * Dev-only verification for the platform-wide dashboard (see
 * services/platform.service.ts). Creates two disposable stores, seeds a
 * delivered order into each (raw driver — only the aggregate math is under
 * test, not order validation), and confirms `getPlatformOverview` correctly
 * sums revenue/orders *across* both stores and ranks them by revenue.
 * Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-platform-overview.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { OrderModel } from "../models/order.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { getPlatformOverview } from "../services/platform.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();

  const before = await getPlatformOverview();

  const storeA = await StoreModel.create({ name: "Verify Overview Store A", slug: `verify-overview-a-${Date.now()}`, status: "active" });
  const storeB = await StoreModel.create({ name: "Verify Overview Store B", slug: `verify-overview-b-${Date.now()}`, status: "active" });

  const orderShape = (storeId: typeof storeA._id, amount: number, index: number) => ({
    storeId,
    customerName: "Verify Customer",
    customerEmail: `verify-${index}@example.invalid`,
    customerPhone: "0000000000",
    shippingAddress: "123 Verify Street",
    items: [],
    subtotal: amount,
    deliveryFee: 0,
    discount: 0,
    totalAmount: amount,
    paymentMethod: "cash_on_delivery",
    paymentStatus: "paid",
    status: "delivered"
  });

  try {
    await SettingsModel.collection.insertOne({ storeId: storeB._id, storeName: "Verify Overview Store B", currency: "AED", currencySymbol: "AED" });
    await OrderModel.collection.insertOne(orderShape(storeA._id, 5000, 0));
    await OrderModel.collection.insertOne(orderShape(storeB._id, 1500, 1));

    const after = await getPlatformOverview();

    assert(
      after.orderSummary.deliveredRevenue === before.orderSummary.deliveredRevenue + 6500,
      "platform-wide delivered revenue includes both new stores' orders (5000 + 1500)"
    );
    assert(
      after.orderSummary.totalOrders === before.orderSummary.totalOrders + 2,
      "platform-wide order count increased by exactly the 2 seeded orders"
    );
    assert(after.stores.total === before.stores.total + 2, "store count includes both newly created stores");
    assert(after.stores.byStatus.active === before.stores.byStatus.active + 2, "both new stores are counted under 'active'");

    const salesIn = (overview: typeof after, currency: string) => overview.sales.find((sale) => sale.currency === currency)?.revenue ?? 0;
    assert(salesIn(after, "PKR") === salesIn(before, "PKR") + 5000, "sales in rupees grew by the shop that sells in rupees only");
    assert(salesIn(after, "AED") === salesIn(before, "AED") + 1500, "a shop with another currency is counted on its own, not added to the rupees");

    const rankedIds = after.topStores.map((store) => store.storeId);
    const posA = rankedIds.indexOf(storeA._id.toString());
    const posB = rankedIds.indexOf(storeB._id.toString());
    if (posA !== -1 && posB !== -1) {
      assert(posA < posB, "the higher-revenue store (A, 5000) ranks above the lower one (B, 1500) in topStores");
    } else {
      logger.info("SKIPPED: topStores ranking check (existing stores' revenue outranked both seeded stores — expected on a store with real revenue history)");
    }

    logger.info("Platform overview verification passed.");
  } finally {
    await SettingsModel.collection.deleteMany({ storeId: storeB._id });
    await OrderModel.collection.deleteMany({ storeId: { $in: [storeA._id, storeB._id] } });
    await StoreModel.deleteMany({ _id: { $in: [storeA._id, storeB._id] } });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Platform overview verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
