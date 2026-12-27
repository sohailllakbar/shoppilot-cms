import { ProductModel } from "../models/product.model.js";
import { StoreModel, type StorePlan } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";

export type PlanLimits = {
  /** `null` means unlimited. */
  maxProducts: number | null;
  /** `null` means unlimited. Counts the people who can sign in to the store's admin now. */
  maxStaffAccounts: number | null;
};

/**
 * What each plan tier actually allows. These are working defaults, not
 * confirmed pricing — the `plan` field existed on Store before this file did
 * but nothing enforced it. Adjust the numbers here once real packaging/pricing
 * is decided; the enforcement plumbing (below) doesn't need to change.
 */
export const PLAN_LIMITS: Record<StorePlan, PlanLimits> = {
  free: { maxProducts: 25, maxStaffAccounts: 2 },
  starter: { maxProducts: 200, maxStaffAccounts: 5 },
  pro: { maxProducts: null, maxStaffAccounts: null }
};

export const getPlanLimits = (plan: StorePlan): PlanLimits => PLAN_LIMITS[plan];

const staffRoleFilter = { role: { $in: ["super_admin" as const, "store_admin" as const] } };

const getStoreOrFail = async (storeId: string) => {
  const store = await StoreModel.findById(storeId);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  return store;
};

/** Samples take no place away from the owner's own products. */
const countProducts = (storeId: string) => ProductModel.countDocuments({ storeId, isSample: { $ne: true } }).setOptions({ skipTenantScope: true });

// Somebody who is switched off leaves their place to a new helper. Switching them on again needs a free place.
const countStaffAccounts = (storeId: string) =>
  UserModel.countDocuments({ storeId, ...staffRoleFilter, isActive: { $ne: false } }).setOptions({ skipTenantScope: true });

/**
 * Throws a 403 if this store's plan has hit its product limit. Call before
 * creating a product. A no-op for plans with no product cap.
 */
export const assertProductLimitNotReached = async (storeId: string) => {
  const store = await getStoreOrFail(storeId);
  const { maxProducts } = getPlanLimits(store.plan);

  if (maxProducts === null) return;

  const currentCount = await countProducts(storeId);

  if (currentCount >= maxProducts) {
    throw new ApiError(
      403,
      `This store's ${store.plan} plan allows up to ${maxProducts} products. Upgrade the plan to add more.`
    );
  }
};

/**
 * Throws a 403 if this store's plan has hit its staff-account limit. Call
 * before creating a store_admin/super_admin login, or switching one on again. A no-op for plans with no
 * staff cap.
 */
export const assertStaffLimitNotReached = async (storeId: string) => {
  const store = await getStoreOrFail(storeId);
  const { maxStaffAccounts } = getPlanLimits(store.plan);

  if (maxStaffAccounts === null) return;

  const currentCount = await countStaffAccounts(storeId);

  if (currentCount >= maxStaffAccounts) {
    throw new ApiError(
      403,
      `This store's ${store.plan} plan allows up to ${maxStaffAccounts} staff accounts. Upgrade the plan to add more.`
    );
  }
};

/** Current usage vs. limit for a store's plan — used by the platform console. */
export const getPlanUsage = async (storeId: string) => {
  const store = await getStoreOrFail(storeId);
  const limits = getPlanLimits(store.plan);

  const [productCount, staffCount] = await Promise.all([countProducts(storeId), countStaffAccounts(storeId)]);

  return {
    plan: store.plan,
    products: { used: productCount, limit: limits.maxProducts },
    staffAccounts: { used: staffCount, limit: limits.maxStaffAccounts }
  };
};
