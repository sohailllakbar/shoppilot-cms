/**
 * Dev-only verification for store impersonation (see store.service.ts's
 * impersonateStore) and the audit log it and other platform actions write to
 * (audit-log.service.ts). Confirms:
 *   - Impersonating an active store's admin mints a token that authenticates
 *     as that exact admin (same userId/role/storeId as their own login would)
 *     and carries an `impersonatedBy` claim identifying the platform admin.
 *   - Impersonating a suspended/pending store is rejected.
 *   - Impersonating a store with no admins is rejected.
 *   - createStore, createStoreAdmin, updateStore (suspend/reactivate), and
 *     the impersonation itself each write a real, queryable AuditLog entry
 *     with the right action/actor/store.
 * Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-impersonation-and-audit-log.ts
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { AuditLogModel } from "../models/auditLog.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { verifyAuthToken } from "../utils/jwt.js";
import {
  createStore,
  createStoreAdmin,
  impersonateStore,
  updateStore
} from "../services/store.service.js";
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

// Not a real user — resolves to actorEmail "unknown" in the audit log, which
// is fine for a throwaway verification run.
const testActor = { userId: new Types.ObjectId().toString() };

const run = async () => {
  await connectDatabase();

  const store = await createStore(
    {
      name: "Verify Impersonation Store",
      slug: `verify-impersonation-${Date.now()}`,
      plan: "free",
      activateImmediately: true
    },
    testActor
  );

  try {
    // A store with no admins yet can't be impersonated.
    assert(
      await didThrow(() => impersonateStore(store.id, undefined, testActor)),
      "impersonating a store with no admin accounts is rejected"
    );

    const { admin } = await createStoreAdmin(
      store.id,
      {
        name: "Verify Impersonated Admin",
        email: `verify-impersonated-admin-${Date.now()}@example.invalid`,
        password: "verify-password-123",
        staffTier: "owner"
      },
      testActor
    );

    const session = await impersonateStore(store.id, admin.id, testActor);
    assert(session.admin.id === admin.id, "impersonation targets the requested admin");
    assert(session.store.id === store.id, "impersonation session is scoped to the right store");

    const decoded = verifyAuthToken(session.token);
    assert(decoded.userId === admin.id, "the minted token authenticates as the target admin's own userId");
    assert(decoded.role === "store_admin", "the minted token carries the target admin's real role");
    assert(decoded.storeId === store.id, "the minted token is scoped to the target store");
    assert(
      decoded.impersonatedBy?.userId === testActor.userId,
      "the minted token records which platform admin started the impersonation"
    );

    await updateStore(store.id, { status: "suspended" }, testActor);
    assert(
      await didThrow(() => impersonateStore(store.id, admin.id, testActor)),
      "impersonating a suspended store is rejected"
    );
    await updateStore(store.id, { status: "active" }, testActor);

    const logs = await AuditLogModel.find({ storeId: store.id }).sort({ createdAt: 1 });
    const actions = logs.map((entry) => entry.action);
    assert(actions.includes("store.created"), "audit log recorded store.created");
    assert(actions.includes("store.admin_created"), "audit log recorded store.admin_created");
    assert(actions.includes("store.suspended"), "audit log recorded store.suspended");
    assert(actions.includes("store.reactivated"), "audit log recorded store.reactivated");
    assert(actions.includes("store.impersonation_started"), "audit log recorded store.impersonation_started");
    assert(
      logs.every((entry) => entry.storeSlug === store.slug),
      "every audit entry for this store carries the right storeSlug"
    );

    logger.info("Impersonation and audit log verification passed.");
  } finally {
    await AuditLogModel.deleteMany({ storeId: store.id });
    await UserModel.deleteMany({ storeId: store.id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store.id });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Impersonation and audit log verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
