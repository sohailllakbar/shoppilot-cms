/**
 * Dev-only verification that deleting a store actually removes its data
 * everywhere `tenantScopePlugin` applies, instead of leaving it orphaned.
 * Seeds one throwaway document directly into every tenant-scoped collection
 * for a disposable store (via the raw driver, bypassing schema validation —
 * the cascade only needs *a* document with the right storeId to exist, not a
 * fully valid business object), calls `deleteStore`, then asserts every one
 * of those collections is empty for that storeId and the Store record itself
 * is gone. Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-store-deletion-cascade.ts
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { StoreModel } from "../models/store.model.js";
import { deleteStore } from "../services/store.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

// Not a real user — deleteStore now records an audit log entry against
// whoever performed it; a made-up id just resolves to "unknown" for that
// entry, which is fine for a throwaway verification run.
const testActor = { userId: new Types.ObjectId().toString() };

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({
    name: "Verify Deletion Store",
    slug: `verify-delete-${Date.now()}`,
    status: "active"
  });

  try {
    await Promise.all(
      tenantScopedModels.map((model) =>
        model.collection.insertOne({ storeId: store._id, _seedMarker: "verify-store-deletion-cascade" })
      )
    );

    for (const model of tenantScopedModels) {
      const seededCount = await model.collection.countDocuments({ storeId: store._id });
      assert(seededCount === 1, `seeded a throwaway document into ${model.modelName}`);
    }

    await deleteStore(store._id.toString(), { confirmSlug: store.slug }, testActor);

    for (const model of tenantScopedModels) {
      const remaining = await model.collection.countDocuments({ storeId: store._id });
      assert(remaining === 0, `${model.modelName} has no remaining documents for the deleted store`);
    }

    const storeStillExists = await StoreModel.exists({ _id: store._id });
    assert(storeStillExists === null, "the Store record itself was deleted");

    logger.info(`Store deletion cascade verification passed across ${tenantScopedModels.length} tenant-scoped models.`);
  } finally {
    // Best-effort cleanup in case an assertion threw before deleteStore ran
    // (deleteStore's own transaction already cleaned up on the success path).
    await Promise.all(tenantScopedModels.map((model) => model.collection.deleteMany({ storeId: store._id })));
    await StoreModel.deleteOne({ _id: store._id });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Store deletion cascade verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
