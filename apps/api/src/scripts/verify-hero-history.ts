/**
 * Dev-only verification for hero version history (see services/heroLayoutDraft.service.ts).
 * Runs against a disposable store in the real database and confirms, for the
 * Text Over Image layout:
 *   - each publish is remembered, newest first, with the live one marked;
 *   - the first publish after history existed also keeps the replaced version;
 *   - restoring a version changes the DRAFT only — the published copy stays;
 *   - the list never grows past the cap.
 * Cleans up after itself even on failure.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-hero-history.ts
 */
import { Types } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { StoreModel } from "../models/store.model.js";
import {
  getTextOverImage,
  listTextOverImageVersions,
  publishTextOverImage,
  restoreTextOverImageVersion
} from "../services/heroTextOverImage.service.js";
import { createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const heroWith = (heading: string) => {
  const config = createDefaultConfig();
  config.content.heading = heading;
  return config;
};

const run = async () => {
  await connectDatabase();
  const store = await StoreModel.create({ name: "Verify Hero History", slug: `verify-hero-history-${Date.now()}`, status: "active", plan: "free" });
  const userId = new Types.ObjectId().toString();

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      await publishTextOverImage("home", heroWith("First"), userId);
      let versions = await listTextOverImageVersions("home");
      assert(versions.length === 1 && versions[0]!.isCurrent, "the first publish is remembered and marked live");

      await publishTextOverImage("home", heroWith("Second"), userId);
      versions = await listTextOverImageVersions("home");
      assert(versions.length === 2, "a second publish adds a second version");
      assert((versions[0]!.config as { content: { heading: string } }).content.heading === "Second" && versions[0]!.isCurrent, "newest first, and it is the live one");
      assert(!versions[1]!.isCurrent, "the older version is not marked live");

      const before = await getTextOverImage("home");
      const restored = await restoreTextOverImageVersion("home", versions[1]!.id, userId, before.revision);
      assert((restored.draft as { content: { heading: string } }).content.heading === "First", "restoring loads the old version into the draft");
      assert((restored.published as { content: { heading: string } }).content.heading === "Second", "restoring leaves the published copy alone");
      assert(restored.hasUnpublishedChanges, "the restored draft shows as an unpublished change");

      let stale = false;
      try {
        await restoreTextOverImageVersion("home", versions[1]!.id, userId, before.revision);
      } catch {
        stale = true;
      }
      assert(stale, "a stale revision is refused");

      for (let index = 0; index < 18; index += 1) await publishTextOverImage("home", heroWith(`Bulk ${index}`), userId);
      versions = await listTextOverImageVersions("home");
      assert(versions.length === 15, "history is capped at 15 versions");
      assert((versions[0]!.config as { content: { heading: string } }).content.heading === "Bulk 17", "the newest survives the cap");
    });
  } finally {
    await HeroSectionModel.collection.deleteMany({ storeId: store._id });
    await StoreModel.deleteOne({ _id: store._id });
    await disconnectDatabase();
  }
};

run().catch(async (error) => {
  logger.error("Hero history verification failed", { error: error instanceof Error ? error.message : String(error) });
  // Not process.exit: on Windows that ends the program before the message above is written.
  process.exitCode = 1;
  await disconnectDatabase();
});
