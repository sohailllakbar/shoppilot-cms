/**
 * One-time backfill: creates a "default" Store representing all data that
 * existed before multi-tenancy, stamps storeId onto every tenant-scoped
 * document, converts the Settings singleton into a per-store document, and
 * rebuilds the affected indexes.
 *
 * Idempotent: every step is guarded so re-running is a no-op once complete.
 * Run with the API server stopped (maintenance window) to avoid racing writes
 * that lack storeId mid-backfill.
 *
 *   pnpm --filter @shoppilot/api migrate:multi-tenant
 *
 * After it finishes, copy the printed DEFAULT_STORE_ID into apps/api/.env.
 */
process.env.TENANT_SCOPE_BYPASS = "1";

import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { logger } from "../utils/logger.js";

import { StoreModel } from "../models/store.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { CategoryModel } from "../models/category.model.js";
import { FAQModel } from "../models/faq.model.js";
import { ProductModel } from "../models/product.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { AttributeGroupModel, AttributeDefinitionModel } from "../models/productAttribute.model.js";
import { InventoryModel } from "../models/inventory.model.js";
import { InventoryHistoryModel } from "../models/inventoryHistory.model.js";
import { CartModel } from "../models/cart.model.js";
import { OrderModel } from "../models/order.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { InvoiceHistoryModel } from "../models/invoiceHistory.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { PaymentHistoryModel } from "../models/paymentHistory.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ReturnRequestHistoryModel } from "../models/returnRequestHistory.model.js";
import { ReviewModel } from "../models/review.model.js";
import { WishlistModel } from "../models/wishlist.model.js";
import { BannerModel } from "../models/banner.model.js";
import { AnnouncementBarSettingsModel, AnnouncementItemModel } from "../models/announcementBar.model.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { NewsletterSubscriberModel } from "../models/newsletter.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { TaxRuleModel } from "../models/taxRule.model.js";
import { TaxCalculationLogModel } from "../models/taxCalculationLog.model.js";
import { ShippingZoneModel } from "../models/shippingZone.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { UserModel } from "../models/user.model.js";

// A structural view of just the Model methods this script uses. The concrete
// Mongoose Model<T> types are mutually incompatible across different schemas,
// so a precise union type isn't practical here — every model in the list below
// really is a Mongoose Model and supports these calls.
type TenantScopedModel = {
  modelName: string;
  updateMany: (filter: Record<string, unknown>, update: Record<string, unknown>) => Promise<{ modifiedCount: number }>;
  countDocuments: (filter: Record<string, unknown>) => Promise<number>;
  syncIndexes: () => Promise<string[]>;
};

const asTenantScopedModel = (model: unknown): TenantScopedModel => model as TenantScopedModel;

// Every tenant-scoped model except Settings, which needs bespoke handling
// (its old singleton key has to be replaced with storeId, not just backfilled).
const tenantScopedModels: TenantScopedModel[] = [
  CategoryModel,
  FAQModel,
  ProductModel,
  CollectionModel,
  AttributeGroupModel,
  AttributeDefinitionModel,
  InventoryModel,
  InventoryHistoryModel,
  CartModel,
  OrderModel,
  CouponModel,
  InvoiceModel,
  InvoiceHistoryModel,
  PaymentTransactionModel,
  PaymentHistoryModel,
  ReturnRequestModel,
  ReturnRequestHistoryModel,
  ReviewModel,
  WishlistModel,
  BannerModel,
  AnnouncementBarSettingsModel,
  AnnouncementItemModel,
  HeroSectionModel,
  NavigationItemModel,
  PageModel,
  PageSectionModel,
  CustomerProfileModel,
  NewsletterSubscriberModel,
  ContactMessageModel,
  TaxRuleModel,
  TaxCalculationLogModel,
  ShippingZoneModel,
  NotificationModel,
  UserModel
].map(asTenantScopedModel);

const findOrCreateDefaultStore = async () => {
  const existing = await StoreModel.findOne({ slug: "default" });

  if (existing) {
    return existing;
  }

  return StoreModel.create({
    name: "Default Store",
    slug: "default",
    status: "active",
    plan: "free"
  });
};

const backfillStoreId = async (model: TenantScopedModel, storeId: unknown) => {
  const result = await model.updateMany(
    { storeId: { $exists: false } },
    { $set: { storeId } }
  );

  logger.info(`${model.modelName}: backfilled ${result.modifiedCount} document(s)`);
};

const migrateSettings = async (storeId: unknown) => {
  await SettingsModel.updateMany({ storeId: { $exists: false } }, { $set: { storeId } });

  // singletonKey is no longer a schema path, so a normal Mongoose $unset gets
  // silently stripped by strict-mode update filtering. Go through the raw
  // driver collection to force it off regardless of schema awareness.
  await SettingsModel.collection.updateMany({}, { $unset: { singletonKey: "" } });

  await SettingsModel.syncIndexes();
  logger.info("SettingsModel: migrated to per-store document");
};

const assertFullyMigrated = async (model: TenantScopedModel) => {
  const missing = await model.countDocuments({ storeId: { $exists: false } });

  if (missing > 0) {
    throw new Error(`${model.modelName}: ${missing} document(s) still missing storeId`);
  }
};

const run = async () => {
  await connectDatabase();

  const defaultStore = await findOrCreateDefaultStore();
  logger.info(`Default store ready: ${defaultStore.slug} (${defaultStore._id.toString()})`);

  for (const model of tenantScopedModels) {
    await backfillStoreId(model, defaultStore._id);
  }

  await migrateSettings(defaultStore._id);

  logger.info("Rebuilding indexes (creates new compound-unique indexes, drops stale single-field ones)...");
  for (const model of tenantScopedModels) {
    await model.syncIndexes();
  }

  logger.info("Verifying every tenant-scoped collection has storeId on every document...");
  for (const model of tenantScopedModels) {
    await assertFullyMigrated(model);
  }
  await assertFullyMigrated(asTenantScopedModel(SettingsModel));

  logger.info("Migration complete.");
  logger.info(`Set DEFAULT_STORE_ID=${defaultStore._id.toString()} in apps/api/.env`);

  await disconnectDatabase();
};

run().catch(async (error: unknown) => {
  logger.error("Migration failed", {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined
  });
  await disconnectDatabase();
  process.exit(1);
});
