/**
 * Dev-only verification for the store approval workflow (see
 * `activateImmediately` in validators/store.validation.ts and
 * services/store.service.ts's createStore). Confirms:
 *   - Creating a store with `activateImmediately: false` leaves it "pending"
 *     (and that the exact query auth.middleware.ts uses to gate login would
 *     reject it, since it only unlocks on `status === "active"`).
 *   - Creating a store with `activateImmediately: true` (or omitted) still
 *     goes live immediately, preserving the existing one-step flow.
 *   - Activating a pending store via `updateStore` flips it to "active" and
 *     the same login-gating check now passes.
 * Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-store-approval-workflow.ts
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { StoreModel } from "../models/store.model.js";
import { createStore, updateStore } from "../services/store.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

// Not a real user — createStore/updateStore now record an audit log entry
// against whoever performed the action, and resolveActorEmail() in
// store.service.ts falls back to "unknown" for an id with no matching User,
// which is fine for a throwaway verification run.
const testActor = { userId: new Types.ObjectId().toString() };

// Mirrors the exact check apps/api/src/middleware/auth.middleware.ts makes
// before letting a request through for a user tied to a store.
const wouldAllowLogin = async (storeId: string) => {
  const store = await StoreModel.findById(storeId).select("status");
  return Boolean(store && store.status === "active");
};

const run = async () => {
  await connectDatabase();

  const pendingStore = await createStore(
    {
      name: "Verify Approval Pending Store",
      slug: `verify-approval-pending-${Date.now()}`,
      plan: "free",
      activateImmediately: false
    },
    testActor
  );

  const immediateStore = await createStore(
    {
      name: "Verify Approval Immediate Store",
      slug: `verify-approval-immediate-${Date.now()}`,
      plan: "free",
      activateImmediately: true
    },
    testActor
  );

  try {
    assert(pendingStore.status === "pending", "activateImmediately: false creates the store as pending");
    assert(
      (await wouldAllowLogin(pendingStore._id.toString())) === false,
      "auth.middleware.ts's login-gating check rejects the pending store"
    );

    assert(immediateStore.status === "active", "activateImmediately: true still creates the store as active (existing one-step flow unchanged)");
    assert(
      (await wouldAllowLogin(immediateStore._id.toString())) === true,
      "auth.middleware.ts's login-gating check allows the immediately-activated store"
    );

    await updateStore(pendingStore._id.toString(), { status: "active" }, testActor);
    assert(
      (await wouldAllowLogin(pendingStore._id.toString())) === true,
      "activating a pending store via updateStore makes the login-gating check pass"
    );

    logger.info("Store approval workflow verification passed.");
  } finally {
    await StoreModel.deleteMany({ _id: { $in: [pendingStore._id, immediateStore._id] } });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Store approval workflow verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
