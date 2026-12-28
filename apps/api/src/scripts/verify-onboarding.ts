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
import { NavigationItemModel } from "../models/navigation.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getOnboardingStatus } from "../services/analytics.service.js";
import { dismissOnboarding } from "../services/settings.service.js";
import { logger } from "../utils/logger.js";
import { removeTestStore } from "./removeTestStore.js";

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
      assert(initial.totalCount === 21, "there are 21 onboarding steps");
      assert(["add-product", "contact-email"].every((id) => stepDone(initial.steps, id) === false), "a brand-new store still has its placeholders to replace");
      const watched = ["dead-links", "forgotten-words", "double-row", "product-photos", "same-photo"];
      assert(watched.every((id) => stepDone(initial.steps, id) === true), "the check does not cry wolf in a brand-new store");
      assert(stepDone(initial.steps, "store-name") === true, "a brand-new store already has its own name");

      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: admin._id, updatedBy: admin._id });
      const afterCategory = await getOnboardingStatus();
      assert(stepDone(afterCategory.steps, "create-category") === true, "creating a category marks that step done immediately (derived live, not cached)");
      assert(stepDone(afterCategory.steps, "add-product") === false, "creating a category does not also mark the unrelated product step done");

      await ProductModel.create({ name: "Verify Product", slug: "verify-product", category: category._id, price: 500, stock: 10, images: ["https://example.com/verify.jpg"], sku: `VERIFY-ONB-${Date.now()}`, createdBy: admin._id, updatedBy: admin._id });
      const afterProduct = await getOnboardingStatus();
      assert(stepDone(afterProduct.steps, "add-product") === true, "creating a product marks that step done");
      assert(afterProduct.completedCount === initial.completedCount + 2, "two more steps are now complete");

      await CouponModel.create({ code: `VERIFYONB${Date.now()}`, title: "Verify Coupon", discountType: "percentage", discountValue: 10 });
      const afterCoupon = await getOnboardingStatus();
      assert(stepDone(afterCoupon.steps, "create-coupon") === true, "creating a coupon marks that step done");

      // What an owner stops seeing after a while.
      const by = { createdBy: admin._id, updatedBy: admin._id };
      const photo = "https://example.com/same.jpg";
      await Promise.all([
        PageSectionModel.create([1, 2].map((sortOrder) => ({ type: "product_grid" as const, pageKey: "home" as const, title: "New Arrivals", dataSource: "latest_products" as const, sortOrder, ...by }))),
        NavigationItemModel.create([{ label: "Eid", linkType: "collection", linkValue: "eid", location: "header", ...by }, { label: "Verify", linkType: "category", linkValue: "verify-category", location: "header", ...by }, { label: "Old", linkType: "page", linkValue: "gone", location: "footer", isActive: false, ...by }]),
        PageModel.create({ title: "About us", slug: "about-us", content: '<p>Lorem ipsum dolor sit amet. <a href="/products">See all</a> or <a href="/pages/care">how to care</a>.</p>', status: "published", ...by }),
        ProductModel.create({ name: "Bare bag", slug: "bare-bag", category: category._id, price: 500, stock: 1, sku: `VERIFY-BARE-${Date.now()}`, ...by }),
        ProductModel.create([1, 2, 3].map((n) => ({ name: `Twin ${n}`, slug: `twin-${n}`, category: category._id, price: 500, stock: 1, images: [photo], sku: `VERIFY-TWIN-${n}-${Date.now()}`, ...by })))
      ]);
      const withFaults = await getOnboardingStatus();
      const faulty = withFaults.steps;
      const words = (id: string) => faulty.find((step) => step.id === id && !step.done)?.description ?? "";
      assert(watched.every((id) => stepDone(faulty, id) === false), "a double row, template words, dead links, a missing photo and a shared photo are all found");
      assert(words("dead-links").includes("“Eid” in your menu") && words("dead-links").includes("One more link"), "the dead links are the one in the menu and the one in the page, not the good or hidden ones");
      assert(words("forgotten-words").startsWith("Your page “About us” says “Lorem ipsum"), "the page with the template words is named");
      assert(words("product-photos").startsWith("Bare bag has no photo"), "the product without a photo is named");
      assert(["Twin 1", "Twin 2", "Twin 3"].every((name) => words("same-photo").includes(name)), "the products with one photo are named");

      const dismissed = await dismissOnboarding(admin.id);
      assert(Boolean(dismissed?.onboardingDismissedAt), "dismissOnboarding sets onboardingDismissedAt");

      const afterDismiss = await getOnboardingStatus();
      assert(afterDismiss.dismissed === true, "getOnboardingStatus reflects the dismissal");
      assert(afterDismiss.completedCount === withFaults.completedCount && withFaults.completedCount === initial.completedCount + 3 - watched.length, "dismissal does not change step completion — the two are independent");
    });
  } finally {
    await removeTestStore(store);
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
