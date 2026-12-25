/**
 * Confirms the compound indexes added for Dashboard/Analytics scale (see
 * order.model.ts and product.model.ts) actually exist on the live database.
 * Mongoose builds schema-declared indexes automatically on connect
 * (autoIndex defaults true, never overridden in this codebase) — this just
 * verifies that actually happened rather than assuming it.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-dashboard-indexes.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { logger } from "../utils/logger.js";

const hasIndex = (indexes: Array<{ key: Record<string, unknown> }>, key: Record<string, number>) =>
  indexes.some((index) => JSON.stringify(index.key) === JSON.stringify(key));

const run = async () => {
  await connectDatabase();
  // Connecting starts building the indexes; on a new database they may not be there yet.
  await Promise.all([OrderModel.init(), ProductModel.init()]);

  const orderIndexes = await OrderModel.collection.indexes();
  const productIndexes = await ProductModel.collection.indexes();

  const checks = [
    ["Order: storeId+status+createdAt", hasIndex(orderIndexes, { storeId: 1, status: 1, createdAt: -1 })],
    ["Order: storeId+createdAt", hasIndex(orderIndexes, { storeId: 1, createdAt: -1 })],
    ["Product: storeId+stock", hasIndex(productIndexes, { storeId: 1, stock: 1 })]
  ] as const;

  for (const [label, present] of checks) {
    if (present) {
      logger.info(`PASSED: ${label} index exists`);
    } else {
      throw new Error(`FAILED: ${label} index is missing`);
    }
  }
};

run()
  .catch((error) => {
    logger.error("verify-dashboard-indexes failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
