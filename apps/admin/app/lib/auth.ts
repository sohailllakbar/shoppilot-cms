"use client";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  /** What this person may do in the store. Empty means everything. */
  staffTier?: "owner" | "manager" | "staff" | "viewer" | null;
  /** The short name of the store this person works in. */
  storeSlug?: string;
  /** Where the store is. Days, examples and some words are not the same in every country. */
  storeCountry?: string;
  /** "https://noor.pk", when the store has a web address of its own. */
  storeAddress?: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

const tokenKey = "shoppilot_admin_token";
const userKey = "shoppilot_admin_user";
const impersonatorTokenKey = "shoppilot_admin_impersonator_token";
const impersonatorUserKey = "shoppilot_admin_impersonator_user";

export const adminRoles = ["platform_admin", "super_admin", "store_admin"] as const;

const canUseStorage = () => typeof window !== "undefined";

export const getToken = () => {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(tokenKey);
};

export const getStoredUser = (): AuthUser | null => {
  if (!canUseStorage()) return null;
  const rawUser = window.localStorage.getItem(userKey);
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    return null;
  }
};

let lastRead: { from: string | null; country: string | undefined } = { from: null, country: undefined };

/** Where the store of this person is. It is asked for with nearly every word, so what was read stays ready. */
export const getStoredCountry = () => {
  const from = canUseStorage() ? window.localStorage.getItem(userKey) : null;
  if (from !== lastRead.from) lastRead = { from, country: getStoredUser()?.storeCountry };
  return lastRead.country;
};

export const isAdminUser = (user: AuthUser | null | undefined): user is AuthUser => {
  return Boolean(user?.isActive && adminRoles.includes(user.role as (typeof adminRoles)[number]));
};

export const setAuth = (token: string, user: AuthUser) => {
  if (!canUseStorage()) return;
  window.localStorage.setItem(tokenKey, token);
  window.localStorage.setItem(userKey, JSON.stringify(user));
};

export const clearAuth = () => {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(tokenKey);
  window.localStorage.removeItem(userKey);
};

export const logout = () => {
  clearAuth();
  window.location.assign("/login");
};

/**
 * Switches the active session to an impersonation session (see
 * POST /api/stores/:id/impersonate), stashing the platform admin's own
 * token/user first so `endImpersonation()` can restore it. The impersonation
 * token itself expires server-side in 30 minutes regardless of whether this
 * is ever explicitly ended.
 */
export const beginImpersonation = (impersonationToken: string, impersonationUser: AuthUser) => {
  if (!canUseStorage()) return;
  const currentToken = getToken();
  const currentUser = getStoredUser();
  if (currentToken && currentUser) {
    window.localStorage.setItem(impersonatorTokenKey, currentToken);
    window.localStorage.setItem(impersonatorUserKey, JSON.stringify(currentUser));
  }
  setAuth(impersonationToken, impersonationUser);
};

/** Non-null only while the current session is an active impersonation. */
export const getImpersonatorSession = (): { token: string; user: AuthUser } | null => {
  if (!canUseStorage()) return null;
  const token = window.localStorage.getItem(impersonatorTokenKey);
  const rawUser = window.localStorage.getItem(impersonatorUserKey);
  if (!token || !rawUser) return null;

  try {
    return { token, user: JSON.parse(rawUser) as AuthUser };
  } catch {
    return null;
  }
};

/** Restores the stashed platform-admin session and clears the impersonation stash. */
export const endImpersonation = () => {
  if (!canUseStorage()) return null;
  const impersonator = getImpersonatorSession();
  window.localStorage.removeItem(impersonatorTokenKey);
  window.localStorage.removeItem(impersonatorUserKey);

  if (impersonator) {
    setAuth(impersonator.token, impersonator.user);
  } else {
    clearAuth();
  }

  return impersonator;
};
