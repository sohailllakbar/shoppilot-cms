import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { publicLogin } from "../config/public-login.js";
import { getTenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { signAuthToken } from "../utils/jwt.js";
import { UserModel, type SafeUser, type UserDocument } from "../models/user.model.js";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "../validators/auth.validation.js";

type AuthResult = {
  token: string;
  user: SafeUser;
};

// Public and customer-only: staff accounts (super_admin/store_admin/platform_admin)
// have their own controlled creation paths (store.service.ts's createStoreAdmin,
// the create-platform-admin.ts script) that this endpoint must never reach.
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

/** `fromStore`: the request came from a store's website, not from the admin. */
export const loginUser = async (input: LoginInput, fromStore = false): Promise<AuthResult> => {
  const contextStoreId = getTenantContext()?.storeId ?? null;

  // Staff email is globally unique, so a bypassed lookup is unambiguous for
  // admins. Customer email is intentionally unique per store; when a storefront
  // sends X-Store-Slug (or single-store deployments set DEFAULT_STORE_ID), keep
  // the lookup inside that store so the same shopper email can safely exist at
  // multiple client stores. A helper can also be a customer of the store: then
  // both accounts are found, and the password tells which one is meant.
  const found = await UserModel.find(
    contextStoreId
      ? { email: input.email, $or: [{ role: { $ne: "customer" } }, { storeId: contextStoreId }] }
      : { email: input.email, role: { $ne: "customer" } }
  )
    .select("+password")
    .setOptions({ skipTenantScope: true });

  const isFirst = (candidate: UserDocument) => (candidate.role === "customer") === fromStore;
  const candidates = [...found.filter(isFirst), ...found.filter((candidate) => !isFirst(candidate))];
  let user: UserDocument | null = null;
  // Also compares when there is no such account: a faster "no" would tell which emails exist.
  for (const candidate of candidates.length ? candidates : [null]) {
    if ((await comparePasswordOf(candidate, input.password)) && candidate) {
      user = candidate;
      break;
    }
  }

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (env.nodeEnv === "production" && user.role === "platform_admin" && input.password === publicLogin.password) {
    throw new ApiError(403, "This password is in the public code, so it does not work here. Make a new one with the create-admin command.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "This account is switched off. Please ask the owner of the store.");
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

/** Somebody who is signed in chooses a new password. Ends every other session, and gives this one a new token. */
export const changePassword = async (userId: string, input: ChangePasswordInput): Promise<AuthResult> => {
  const user = await UserModel.findById(userId).select("+password").setOptions({ skipTenantScope: true });

  if (!user || !(await user.comparePassword(input.currentPassword))) throw new ApiError(400, "This is not the password you have now");
  if (input.password === input.currentPassword) throw new ApiError(400, "Please choose a password that is different from the one you have now");
  if (input.password === publicLogin.password) throw new ApiError(400, "Everybody can know this password. Please choose another one");

  user.password = input.password;
  user.passwordChangedAt = new Date();
  await user.save();

  const safeUser = user.toSafeUser();
  return { token: signAuthToken({ userId: safeUser.id, role: safeUser.role, storeId: safeUser.storeId }), user: safeUser };
};
