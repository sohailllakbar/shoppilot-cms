/**
 * Dev-only verification for email delivery (see utils/mailer.ts and its use
 * in services/store.service.ts). This environment has no real SMTP
 * credentials configured, so this can't verify an actual send — instead it
 * confirms the graceful-degradation path end to end: creating a store admin
 * / resetting a password never throws just because SMTP isn't set up, the
 * account/new password are still created for real, and the response
 * correctly reports `emailed: false` so the UI knows to fall back to
 * showing credentials on-screen instead of claiming an email went out.
 * Safe to re-run; cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-email-delivery.ts
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { createStore, createStoreAdmin, resetStoreAdminPassword } from "../services/store.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  logger.info(`PASSED: ${message}`);
};

// Not a real user — these calls now record an audit log entry against
// whoever performed them; a made-up id just resolves to "unknown" for that
// entry, which is fine for a throwaway verification run.
const testActor = { userId: new Types.ObjectId().toString() };

const run = async () => {
  await connectDatabase();

  if (env.smtpHost) {
    logger.info(`SKIPPED: SMTP_HOST is set (${env.smtpHost}) — this script only verifies the no-SMTP fallback path.`);
    await disconnectDatabase();
    return;
  }

  const store = await createStore(
    {
      name: "Verify Email Delivery Store",
      slug: `verify-email-${Date.now()}`,
      plan: "free",
      activateImmediately: true
    },
    testActor
  );

  try {
    const created = await createStoreAdmin(
      store._id.toString(),
      {
        name: "Verify Admin",
        email: `verify-email-admin-${Date.now()}@example.invalid`,
        password: "verify-password-123",
        staffTier: "owner"
      },
      testActor
    );

    assert(created.emailed === false, "createStoreAdmin reports emailed: false when SMTP isn't configured");
    assert(Boolean(created.admin.email), "the admin account was still created for real, even though the email wasn't sent");

    const reset = await resetStoreAdminPassword(store._id.toString(), created.admin.id, testActor);
    assert(reset.emailed === false, "resetStoreAdminPassword reports emailed: false when SMTP isn't configured");
    assert(Boolean(reset.newPassword), "a real new password was still generated, even though the email wasn't sent");

    logger.info("Email delivery fallback verification passed.");
  } finally {
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
    await disconnectDatabase();
  }
};

run().catch(async (error: unknown) => {
  logger.error("Email delivery verification failed", {
    message: error instanceof Error ? error.message : String(error)
  });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
