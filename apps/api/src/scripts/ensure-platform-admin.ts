/**
 * One-off dev utility: finds an existing platform_admin, or creates one with a
 * known password, so the platform console can be reached locally without a
 * seed script. Not part of the app — safe to delete after use.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/ensure-platform-admin.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { UserModel } from "../models/user.model.js";
import { logger } from "../utils/logger.js";

const EMAIL = "claude-session@shoppilot.local";
const PASSWORD = "PlatformAdmin123!";

const run = async () => {
  await connectDatabase();

  const existing = await UserModel.findOne({ email: EMAIL }).setOptions({ skipTenantScope: true });

  if (existing) {
    logger.info("Session platform_admin already exists", { email: existing.email, id: existing.id });
    return;
  }

  const created = await UserModel.create({
    name: "Platform Admin",
    email: EMAIL,
    password: PASSWORD,
    role: "platform_admin",
    storeId: null,
    isActive: true
  });

  logger.info("Created platform_admin", { email: created.email, password: PASSWORD, id: created.id });
};

run()
  .catch((error) => {
    logger.error("ensure-platform-admin failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
