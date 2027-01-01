import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { publicLogin } from "../config/public-login.js";
import { getTenantContext } from "../context/tenant-context.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { readSignInTicket, signAuthToken, signSignInTicket } from "../utils/jwt.js";
import { tidyCode } from "../utils/second-step.js";
import { UserModel, type SafeUser, type UserDocument } from "../models/user.model.js";
import type { ChangePasswordInput, LoginCodeInput, LoginInput, RegisterInput } from "../validators/auth.validation.js";
import { openSession, renewSession } from "./adminSession.service.js";
import { checkCode } from "./secondStep.service.js";

type AuthResult = {
  token: string;
  user: SafeUser & { storeCountry?: string };
};

/** The admin writes days, prices and words as people do where the store is. */
export const countryOfStore = async (storeId: UserDocument["storeId"]) => (storeId ? ((await SettingsModel.findOne({ storeId }).setOptions({ skipTenantScope: true }).select("country").lean())?.country ?? "") : "");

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

// Reject at login time too, not just on later protected requests: a suspended store's admin should get a clear
// message at once, not a token that then mysteriously fails on the very next call.
const assertStoreIsActive = async (user: UserDocument) => {
  if (!user.storeId) return;
  const store = await StoreModel.findById(user.storeId).select("status");
  if (!store || store.status !== "active") throw new ApiError(403, "This store is not currently active");
};

const letIn = async (user: UserDocument, device?: string): Promise<AuthResult> => {
  await UserModel.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } }).setOptions({ skipTenantScope: true });
  const safeUser = user.toSafeUser();
  // Shoppers keep a simple token: their store asks the API far more often, and has no list of devices.
  if (user.role === "customer") return { token: signAuthToken({ userId: safeUser.id, role: safeUser.role, storeId: safeUser.storeId }), user: safeUser };
  return { token: await openSession(user, device), user: { ...safeUser, storeCountry: await countryOfStore(user.storeId) } };
};

/** `fromStore`: the request came from a store's website, not from the admin. */
export const loginUser = async (input: LoginInput, fromStore = false): Promise<AuthResult | { needsCode: true; ticket: string }> => {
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

  await assertStoreIsActive(user);

  if (user.secondStepSince) {
    // The store has no field for a code. Without this, its sign-in would be a way around the second step.
    if (fromStore) throw new ApiError(403, "This account is for the admin of the shop. Please sign in there.");
    return { needsCode: true, ticket: signSignInTicket(user.id) };
  }

  return letIn(user, input.device);
};

/** The second half of signing in: what the first half gave, and a code from the phone or a spare one. */
export const finishLogin = async (input: LoginCodeInput): Promise<AuthResult & { spareCodesLeft: number }> => {
  const tooLate = new ApiError(401, "This took too long. Please type your email and password again.");
  const ticket = readSignInTicket(input.ticket);
  if (!ticket) throw tooLate;

  const user = await UserModel.findById(ticket.userId).select("+secondStep").setOptions({ skipTenantScope: true });
  if (!user?.isActive || (user.passwordChangedAt && ticket.issuedAt < Math.floor(user.passwordChangedAt.getTime() / 1000))) throw tooLate;
  await assertStoreIsActive(user);
  // Switched off a moment ago by somebody who helps: the password was right, so that is enough now.
  if (user.secondStepSince) await checkCode(user, input.code);

  const isSpare = !/^\d{6}$/.test(tidyCode(input.code));
  return { ...(await letIn(user, input.device)), spareCodesLeft: Math.max(0, (user.secondStep?.codes?.length ?? 0) - (isSpare ? 1 : 0)) };
};

/** Somebody who is signed in chooses a new password. Ends every other session, and gives this one a new token. */
export const changePassword = async (userId: string, input: ChangePasswordInput, sessionId?: string | null): Promise<AuthResult> => {
  const user = await UserModel.findById(userId).select("+password").setOptions({ skipTenantScope: true });

  if (!user || !(await user.comparePassword(input.currentPassword))) throw new ApiError(400, "This is not the password you have now");
  if (input.password === input.currentPassword) throw new ApiError(400, "Please choose a password that is different from the one you have now");
  if (input.password === publicLogin.password) throw new ApiError(400, "Everybody can know this password. Please choose another one");

  user.password = input.password;
  user.passwordChangedAt = new Date();
  await user.save();

  const safeUser = user.toSafeUser();
  if (user.role === "customer") return { token: signAuthToken({ userId: safeUser.id, role: safeUser.role, storeId: safeUser.storeId }), user: safeUser };
  // The other devices leave the list, and hear no news anymore.
  return { token: await renewSession(user, sessionId, input.device), user: safeUser };
};
