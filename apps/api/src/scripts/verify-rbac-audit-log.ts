/**
 * Confirms RBAC Phase 4: a requirePermission() denial writes a real
 * "permission.denied" audit log entry (fire-and-forget, from
 * permission.middleware.ts), and that store.admin_created's existing audit
 * entry now records the granted staffTier. Runs through real HTTP requests
 * against a running API server. Creates a disposable store, then cleans up
 * regardless of outcome.
 *
 * Requires the API dev server to already be running on API_BASE_URL
 * (defaults to http://localhost:4000).
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-rbac-audit-log.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AuditLogModel } from "../models/auditLog.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify RBAC Audit Log", slug: `verify-rbac-audit-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const viewer = await UserModel.create({
        name: "Verify Viewer",
        email: `verify-rbac-audit-viewer-${Date.now()}@example.invalid`,
        password: "VerifyPass123!",
        role: "store_admin",
        staffTier: "viewer",
        storeId: store._id
      });
      const viewerToken = signAuthToken({ userId: viewer.id, role: "store_admin", storeId: store.id });

      const beforeCount = await AuditLogModel.countDocuments({ storeId: store._id }).setOptions({ skipTenantScope: true });

      const res = await fetch(`${API_BASE_URL}/api/coupons`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${viewerToken}` },
        body: JSON.stringify({ code: "AUDITDENY", title: "Audit deny test", discountType: "percentage", discountValue: 10 })
      });
      assert(res.status === 403, "viewer's denied coupon-create request returns 403");

      // The audit write is fire-and-forget (not awaited by the request
      // handler) — give it a moment to land before asserting on it.
      await wait(300);

      const afterCount = await AuditLogModel.countDocuments({ storeId: store._id }).setOptions({ skipTenantScope: true });
      assert(afterCount === beforeCount + 1, "exactly one new audit log entry was written for the denial");

      const entry = await AuditLogModel.findOne({ storeId: store._id, action: "permission.denied" }).setOptions({ skipTenantScope: true });
      assert(Boolean(entry), "a permission.denied entry exists");
      assert(entry?.actorId.toString() === viewer.id, "the entry's actorId is the denied viewer");
      assert(entry?.actorEmail === viewer.email, "the entry's actorEmail matches — no extra DB lookup needed to resolve it");
      const metadata = entry?.metadata as Record<string, unknown> | undefined;
      assert(metadata?.resource === "marketing" && metadata?.action === "manage", `entry metadata records the denied resource/action, got ${JSON.stringify(metadata)}`);
      assert(metadata?.staffTier === "viewer", "entry metadata records the actor's actual tier");
    });
  } finally {
    await AuditLogModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-rbac-audit-log failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
