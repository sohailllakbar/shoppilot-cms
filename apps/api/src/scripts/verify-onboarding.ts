/**
 * Confirms the onboarding checklist (F: Phase E) actually derives its steps
 * from real data rather than a persisted flag, and that dismissal is
 * correctly scoped to Settings.onboardingDismissedAt — creates a disposable
 * store, checks step completion as real data is added, dismisses it, then
 * cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-onboarding.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getOnboardingStatus } from "../services/analytics.service.js";
import { dismissOnboarding } from "../services/settings.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const stepDone = (steps: Awaited<ReturnType<typeof getOnboardingStatus>>["steps"], id: string) => steps.find((step) => step.id === id)?.done;

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Onboarding", slug: `verify-onboarding-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const admin = await UserModel.create({ name: "Verify Admin", email: `verify-onboarding-admin-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });

      const initial = await getOnboardingStatus();
      assert(initial.dismissed === false, "a brand-new store's onboarding is not dismissed");
      assert(initial.totalCount === 13, "there are 13 onboarding steps");
      assert(["add-product", "store-name", "contact-email"].every((id) => stepDone(initial.steps, id) === false), "a brand-new store still has its placeholders to replace");

      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: admin._id, updatedBy: admin._id });
      const afterCategory = await getOnboardingStatus();
      assert(stepDone(afterCategory.steps, "create-category") === true, "creating a category marks that step done immediately (derived live, not cached)");
      assert(stepDone(afterCategory.steps, "add-product") === false, "creating a category does not also mark the unrelated product step done");

      await ProductModel.create({ name: "Verify Product", slug: "verify-product", category: category._id, price: 500, stock: 10, sku: `VERIFY-ONB-${Date.now()}`, createdBy: admin._id, updatedBy: admin._id });
      const afterProduct = await getOnboardingStatus();
      assert(stepDone(afterProduct.steps, "add-product") === true, "creating a product marks that step done");
      assert(afterProduct.completedCount === initial.completedCount + 2, "two more steps are now complete");

      await CouponModel.create({ code: `VERIFYONB${Date.now()}`, title: "Verify Coupon", discountType: "percentage", discountValue: 10, createdBy: admin._id, updatedBy: admin._id });
      const afterCoupon = await getOnboardingStatus();
      assert(stepDone(afterCoupon.steps, "create-coupon") === true, "creating a coupon marks that step done");

      const dismissed = await dismissOnboarding(admin.id);
      assert(Boolean(dismissed?.onboardingDismissedAt), "dismissOnboarding sets onboardingDismissedAt");

      const afterDismiss = await getOnboardingStatus();
      assert(afterDismiss.dismissed === true, "getOnboardingStatus reflects the dismissal");
      assert(afterDismiss.completedCount === initial.completedCount + 3, "dismissal does not change step completion — the two are independent");
    });
  } finally {
    await SettingsModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CouponModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ProductModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CategoryModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-onboarding failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
