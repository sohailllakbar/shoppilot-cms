import bcrypt from "bcryptjs";
import { getTenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { signAuthToken } from "../utils/jwt.js";
import { UserModel, type SafeUser, type UserDocument } from "../models/user.model.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validation.js";

type AuthResult = {
  token: string;
  user: SafeUser;
};

// Public and customer-only: staff accounts (super_admin/store_admin/platform_admin)
// have their own controlled creation paths (store.service.ts's createStoreAdmin,
// the ensure-platform-admin.ts script) that this endpoint must never reach.
export const registerUser = async (input: RegisterInput): Promise<AuthResult> => {
  const storeId = getTenantContext()?.storeId ?? null;

  if (!storeId) {
    throw new ApiError(400, "Store context required");
  }

  // The DEFAULT_STORE_ID fallback is not filtered by status, so check it here as login does.
  const store = await StoreModel.findById(storeId).select("status");

  if (!store || store.status !== "active") {
    throw new ApiError(403, "This store is not currently active");
  }

  const existingUser = await UserModel.exists({ email: input.email, role: "customer", storeId }).setOptions({
    skipTenantScope: true
  });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const user = await UserModel.create({ ...input, role: "customer", storeId });
  const safeUser = user.toSafeUser();

  return {
    token: signAuthToken({
      userId: safeUser.id,
      role: safeUser.role,
      storeId: safeUser.storeId
    }),
    user: safeUser
  };
};

// The hash of a random text nobody knows.
const nobodysPassword = "$2b$12$rA439J4tMuc8sy1s5tGtIe86ymN40MLWKsi8e.I3QhWfAyHQlRPL.";
const comparePasswordOf = (user: UserDocument | null, password: string) => (user ? user.comparePassword(password) : bcrypt.compare(password, nobodysPassword));

export const loginUser = async (input: LoginInput): Promise<AuthResult> => {
  const contextStoreId = getTenantContext()?.storeId ?? null;

  // Staff email is globally unique, so a bypassed lookup is unambiguous for
  // admins. Customer email is intentionally unique per store; when a storefront
  // sends X-Store-Slug (or single-store deployments set DEFAULT_STORE_ID), keep
  // the lookup inside that store so the same shopper email can safely exist at
  // multiple client stores.
  const user = await UserModel.findOne(
    contextStoreId
      ? { email: input.email, $or: [{ role: { $ne: "customer" } }, { storeId: contextStoreId }] }
      : { email: input.email, role: { $ne: "customer" } }
  )
    .select("+password")
    .setOptions({ skipTenantScope: true });

  // Also compares when there is no such account: a faster "no" would tell which emails exist.
  if (!(await comparePasswordOf(user, input.password)) || !user) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new ApiError(403, "User account is inactive");
  }

  if (user.storeId) {
    // Reject at login time too, not just on later protected requests — a
    // suspended store's admin should get a clear "this store isn't active"
    // message immediately, not a token that then mysteriously fails on the
    // very next call.
    const store = await StoreModel.findById(user.storeId).select("status");

    if (!store || store.status !== "active") {
      throw new ApiError(403, "This store is not currently active");
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  const safeUser = user.toSafeUser();

  return {
    token: signAuthToken({
      userId: safeUser.id,
      role: safeUser.role,
      storeId: safeUser.storeId
    }),
    user: safeUser
  };
};
