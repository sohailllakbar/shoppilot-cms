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

    // Every filter below names a record made by this script, so a broken rule can only ever hit test data.
    const onlyB = { _id: categoryB._id, slug: categoryB.slug };
    const attempts: Array<[string, () => PromiseLike<unknown>, (result: unknown) => boolean]> = [
      ["findOne", () => CategoryModel.findOne(onlyB), (result) => result === null],
      ["countDocuments", () => CategoryModel.countDocuments(onlyB), (result) => result === 0],
      ["distinct", () => CategoryModel.distinct("slug", onlyB), (result) => (result as unknown[]).length === 0],
      ["aggregate", () => CategoryModel.aggregate([{ $match: onlyB }]), (result) => (result as unknown[]).length === 0],
      ["findOneAndUpdate", () => CategoryModel.findOneAndUpdate(onlyB, { name: "Changed by A" }), (result) => result === null],
      ["updateOne", () => CategoryModel.updateOne(onlyB, { name: "Changed by A" }), (result) => (result as { matchedCount: number }).matchedCount === 0],
      ["updateMany", () => CategoryModel.updateMany(onlyB, { name: "Changed by A" }), (result) => (result as { matchedCount: number }).matchedCount === 0],
      ["findOneAndDelete", () => CategoryModel.findOneAndDelete(onlyB), (result) => result === null],
      ["deleteOne", () => CategoryModel.deleteOne(onlyB), (result) => (result as { deletedCount: number }).deletedCount === 0],
      ["deleteMany", () => CategoryModel.deleteMany(onlyB), (result) => (result as { deletedCount: number }).deletedCount === 0]
    ];

    for (const [name, attempt, isBlocked] of attempts) {
      await tenantContextStorage.run({ storeId: storeA._id.toString(), role: "store_admin", userId: null, isPlatformAdmin: false }, async () => {
        assert(isBlocked(await attempt()), `${name} from store A does not reach store B's category`);
      });
      await tenantContextStorage.run({ storeId: null, role: null, userId: null, isPlatformAdmin: false }, async () => {
        const failure = await Promise.resolve(attempt()).then(() => null, (error: unknown) => error);
        assert(failure instanceof Error && failure.message === "Store context required", `${name} with no store in context is refused`);
      });
    }

    await tenantContextStorage.run({ storeId: storeB._id.toString(), role: "store_admin", userId: null, isPlatformAdmin: false }, async () => {
      const untouched = await CategoryModel.findById(categoryB._id);
      assert(untouched?.name === "Store B Category", "store B's category is still there and unchanged");

      const [inserted] = await CategoryModel.insertMany([
        { name: "Store B Bulk", slug: `store-b-bulk-${Date.now()}`, createdBy: storeB._id, updatedBy: storeB._id }
      ]);
      if (inserted) createdCategoryIds.push(inserted._id);
      assert(String(inserted?.storeId) === String(storeB._id), "insertMany stamps the current store");
      assert(String(categoryB.storeId) === String(storeB._id), "create stamps the current store");
    });

    logger.info("All tenant isolation checks passed.");
  } finally {
    if (createdCategoryIds.length) await CategoryModel.deleteMany({ _id: { $in: createdCategoryIds } }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteMany({ _id: { $in: [storeA._id, storeB._id] } });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Tenant isolation verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
