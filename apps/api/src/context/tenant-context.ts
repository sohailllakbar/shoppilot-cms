import { AsyncLocalStorage } from "node:async_hooks";
import type { UserRole } from "../models/user.model.js";

export type TenantContext = {
  storeId: string | null;
  role: UserRole | null;
  userId: string | null;
  isPlatformAdmin: boolean;
  bypassTenantScope?: boolean;
};

export const tenantContextStorage = new AsyncLocalStorage<TenantContext>();

export const getTenantContext = (): TenantContext | undefined => {
  return tenantContextStorage.getStore();
};

export const setTenantContext = (patch: Partial<TenantContext>): void => {
  const current = tenantContextStorage.getStore();

  if (!current) {
    tenantContextStorage.enterWith({
      storeId: null,
      role: null,
      userId: null,
      isPlatformAdmin: false,
      ...patch
    });
    return;
  }

  Object.assign(current, patch);
};

export const requireStoreId = (): string => {
  const context = getTenantContext();

  if (context?.bypassTenantScope) {
    throw new Error("requireStoreId() cannot be used inside a tenant-scope bypass");
  }

  if (!context?.storeId) {
    throw new Error("Store context required");
  }

  return context.storeId;
};

export const isTenantScopeBypassed = (): boolean => {
  if (process.env.TENANT_SCOPE_BYPASS === "1") {
    return true;
  }

  return getTenantContext()?.bypassTenantScope === true;
};
