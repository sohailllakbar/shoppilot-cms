"use client";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

const tokenKey = "shoppilot_admin_token";
const userKey = "shoppilot_admin_user";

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
