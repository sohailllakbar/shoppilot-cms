/**
 * Dev-only sanity check for the tenant-scope plugin: creates two Stores, one
 * Category each, then confirms a request scoped to store A cannot see store
 * B's data via either list or direct-by-id lookup (the IDOR check). Cleans up
 * only the documents it created. Safe to re-run.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-tenant-isolation.ts
 */
import type { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { StoreModel } from "../models/store.model.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();

  const storeA = await StoreModel.create({ name: "Verify Store A", slug: `verify-a-${Date.now()}`, status: "active" });
  const storeB = await StoreModel.create({ name: "Verify Store B", slug: `verify-b-${Date.now()}`, status: "active" });
  const createdCategoryIds: Types.ObjectId[] = [];

  try {
    const categoryA = await tenantContextStorage.run(
      { storeId: storeA._id.toString(), role: "store_admin", userId: null, isPlatformAdmin: false },
      () =>
        CategoryModel.create({
          name: "Store A Category",
          slug: `store-a-category-${Date.now()}`,
          createdBy: storeA._id,
          updatedBy: storeA._id
        })
    );
    createdCategoryIds.push(categoryA._id);

    const categoryB = await tenantContextStorage.run(
      { storeId: storeB._id.toString(), role: "store_admin", userId: null, isPlatformAdmin: false },
      () =>
        CategoryModel.create({
          name: "Store B Category",
          slug: `store-b-category-${Date.now()}`,
          createdBy: storeB._id,
          updatedBy: storeB._id
        })
    );
    createdCategoryIds.push(categoryB._id);

    await tenantContextStorage.run(
      { storeId: storeA._id.toString(), role: "store_admin", userId: null, isPlatformAdmin: false },
      async () => {
        const listedFromA = await CategoryModel.find({});
        assert(
          listedFromA.every((category) => category.id !== categoryB.id),
          "store A's category list does not include store B's category"
        );

        const directLookup = await CategoryModel.findById(categoryB._id);
        assert(directLookup === null, "direct findById(store B's category) from store A's context returns null");
      }
    );

    await tenantContextStorage.run({ storeId: null, role: null, userId: null, isPlatformAdmin: false }, async () => {
      let threw = false;
      try {
        await CategoryModel.find({});
      } catch {
        threw = true;
      }
      assert(threw, "a query with no storeId in context fails closed instead of returning all stores' data");
    });

    logger.info("All tenant isolation checks passed.");
  } finally {
    await CategoryModel.deleteMany({ _id: { $in: createdCategoryIds } }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteMany({ _id: { $in: [storeA._id, storeB._id] } });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Tenant isolation verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  process.exit(1);
});
