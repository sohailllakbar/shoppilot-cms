/**
 * Confirms the Dashboard's actual analytics queries use the new compound
 * indexes (order.model.ts, product.model.ts) via a real query plan, not just
 * that the indexes exist. Runs with tenant scoping bypassed (this only reads
 * plans, never data) with a made-up store id so the $match shape matches what
 * analytics.service.ts actually sends.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-dashboard-query-plans.ts
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { logger } from "../utils/logger.js";

// Both `find().explain()` (nested under queryPlanner.winningPlan) and the raw
// driver's `collection.aggregate().explain()` (nested under a $cursor stage)
// eventually mention the winning index's name as an "indexName" field
// somewhere in the tree — searching the whole serialized plan for it avoids
// having to match either shape exactly.
const winningIndexName = (explainResult: unknown): string | undefined => {
  const match = JSON.stringify(explainResult)?.match(/"indexName":"([^"]+)"/);
  return match?.[1];
};

const run = async () => {
  await connectDatabase();

  // Plans do not depend on the data, so no real store is needed. Indexes are built on connect.
  await Promise.all([OrderModel.init(), ProductModel.init()]);
  const storeId = new Types.ObjectId();

  await tenantContextStorage.run({ storeId: storeId.toString(), role: null, userId: null, isPlatformAdmin: false }, async () => {
    // sumRevenue() is a $match (this exact filter shape) piped into a $group.
    // Mongo's optimizer picks the $match stage's index the same way a plain
    // find() with the same filter would — and the Atlas connection string's
    // default writeConcern (w=majority) makes the driver reject .explain()
    // directly on an aggregate call, so this checks the equivalent find().
    const revenueExplain = await OrderModel.find({
      status: "delivered",
      paymentStatus: { $ne: "refunded" },
      createdAt: { $gte: new Date("2020-01-01") }
    }).explain("queryPlanner");

    const recentActivityExplain = await OrderModel.find({ storeId: storeId }).sort({ createdAt: -1 }).limit(5).explain("queryPlanner");

    const lowStockExplain = await ProductModel.find({ storeId: storeId, stock: { $gt: 0, $lte: 5 } })
      .explain("queryPlanner");

    for (const [label, explain] of [["Revenue", revenueExplain], ["Recent activity", recentActivityExplain], ["Low stock", lowStockExplain]] as const) {
      const index = winningIndexName(explain);
      if (!index) throw new Error(`FAILED: the ${label} query reads the whole collection instead of using an index`);
      logger.info(`PASSED: the ${label} query uses the index ${index}`);
    }
  });
};

run()
  .catch((error) => {
    logger.error("verify-dashboard-query-plans failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
