/**
 * RBAC Phase 1: backfills every existing store_admin/super_admin account
 * (across every store) to staffTier "owner" — the coarse "can do
 * everything" tier that's the exact behavior these accounts already had
 * before staffTier existed, so this changes zero actual access on its own.
 * Idempotent and safe to re-run: only ever sets accounts that don't already
 * have a staffTier, never overwrites one that's already set (e.g. by a
 * later invite flow using a narrower tier).
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/migrate-staff-tiers.ts
 *
 * Pass --dry-run to see the count that WOULD be updated without writing.
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { UserModel } from "../models/user.model.js";
import { logger } from "../utils/logger.js";

const isDryRun = process.argv.includes("--dry-run");

const run = async () => {
  await connectDatabase();

  const filter = {
    role: { $in: ["store_admin" as const, "super_admin" as const] },
    $or: [{ staffTier: { $exists: false } }, { staffTier: null }]
  };

  // skipTenantScope: this touches every store, not one tenant's slice —
  // the platform-wide equivalent of what tenantScopePlugin exists to
  // prevent an ordinary request handler from ever doing by accident.
  const affected = await UserModel.countDocuments(filter).setOptions({ skipTenantScope: true });

  logger.info(`Found ${affected} store_admin/super_admin account(s) with no staffTier set.`);

  if (isDryRun) {
    logger.info("--dry-run: no changes written.");
    return;
  }

  if (affected === 0) {
    logger.info("Nothing to do — every staff account already has a staffTier.");
    return;
  }

  const result = await UserModel.updateMany(filter, { $set: { staffTier: "owner" } }).setOptions({ skipTenantScope: true });

  logger.info(`Backfilled ${result.modifiedCount} account(s) to staffTier: "owner".`);

  const remaining = await UserModel.countDocuments({
    role: { $in: ["store_admin" as const, "super_admin" as const] },
    $or: [{ staffTier: { $exists: false } }, { staffTier: null }]
  }).setOptions({ skipTenantScope: true });

  if (remaining > 0) {
    throw new Error(`${remaining} staff account(s) still have no staffTier after the backfill — investigate before relying on tier-based enforcement.`);
  }

  logger.info("Verified: every store_admin/super_admin account now has a staffTier.");
};

run()
  .catch((error) => {
    logger.error("migrate-staff-tiers failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
