/**
 * Dev-only verification for plan-limit enforcement (see
 * services/plan-limit.service.ts). Creates a disposable "free" plan store,
 * seeds it up to its product and staff-account limits via the raw driver
 * (bypassing schema validation — the checks only care about document
 * *counts*, not valid business objects), and confirms:
 *   - `assertProductLimitNotReached` / `assertStaffLimitNotReached` throw
 *     once the store is at its limit, and don't before that.
 *   - `getPlanUsage` reports the right used/limit numbers.
 * Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-plan-limits.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import {
  PLAN_LIMITS,
  assertProductLimitNotReached,
  assertStaffLimitNotReached,
  getPlanUsage
} from "../services/plan-limit.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

const didThrow = async (task: () => Promise<unknown>) => {
  try {
    await task();
    return false;
  } catch {
    return true;
  }
};

const run = async () => {
  await connectDatabase();

  const { maxProducts, maxStaffAccounts } = PLAN_LIMITS.free;

  if (maxProducts === null || maxStaffAccounts === null) {
    throw new Error("This verification assumes the free plan has finite limits — update the script if that changes.");
  }

  const store = await StoreModel.create({
    name: "Verify Plan Limits Store",
    slug: `verify-plan-limits-${Date.now()}`,
    status: "active",
    plan: "free"
  });

  try {
    // --- Products ---
    const seedProducts = (count: number, offset: number) =>
      Promise.all(
        Array.from({ length: count }, (_, index) => {
          const seedIndex = offset + index;
          return ProductModel.collection.insertOne({
            storeId: store._id,
            name: `Seed product ${seedIndex}`,
            slug: `seed-product-${store._id.toString()}-${seedIndex}`,
            sku: `SEED-${store._id.toString()}-${seedIndex}`
          });
        })
      );

    await seedProducts(maxProducts - 1, 0);
    assert(
      await didThrow(() => assertProductLimitNotReached(store._id.toString())) === false,
      `product creation is still allowed at ${maxProducts - 1}/${maxProducts} products`
    );

    await seedProducts(1, maxProducts - 1);
    assert(
      await didThrow(() => assertProductLimitNotReached(store._id.toString())) === true,
      `product creation is rejected once the store reaches its ${maxProducts}-product free-plan limit`
    );

    // --- Staff accounts ---
    const seedStaff = (count: number, offset: number) =>
      Promise.all(
        Array.from({ length: count }, (_, index) => {
          const seedIndex = offset + index;
          return UserModel.collection.insertOne({
            storeId: store._id,
            role: "store_admin",
            name: `Seed staff ${seedIndex}`,
            email: `seed-staff-${store._id.toString()}-${seedIndex}@example.invalid`,
            password: "not-a-real-hash"
          });
        })
      );

    await seedStaff(maxStaffAccounts - 1, 0);
    assert(
      await didThrow(() => assertStaffLimitNotReached(store._id.toString())) === false,
      `staff creation is still allowed at ${maxStaffAccounts - 1}/${maxStaffAccounts} staff accounts`
    );

    await seedStaff(1, maxStaffAccounts - 1);
    assert(
      await didThrow(() => assertStaffLimitNotReached(store._id.toString())) === true,
      `staff creation is rejected once the store reaches its ${maxStaffAccounts}-account free-plan limit`
    );

    // --- Usage reporting ---
    const usage = await getPlanUsage(store._id.toString());
    assert(usage.plan === "free", "getPlanUsage reports the store's plan");
    assert(usage.products.used === maxProducts && usage.products.limit === maxProducts, "getPlanUsage reports correct product usage/limit");
    assert(
      usage.staffAccounts.used === maxStaffAccounts && usage.staffAccounts.limit === maxStaffAccounts,
      "getPlanUsage reports correct staff usage/limit"
    );

    logger.info("Plan limit verification passed.");
  } finally {
    await ProductModel.collection.deleteMany({ storeId: store._id });
    await UserModel.collection.deleteMany({ storeId: store._id });
    await StoreModel.deleteOne({ _id: store._id });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Plan limit verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
