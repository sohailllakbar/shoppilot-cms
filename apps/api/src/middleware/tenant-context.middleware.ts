import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { tenantContextStorage, type TenantContext } from "../context/tenant-context.js";

/**
 * Seeds a tenant context for every request, defaulting to DEFAULT_STORE_ID so
 * unauthenticated/public routes (storefront browsing) resolve to a store without
 * any change on the caller's side. `authenticate` overwrites this with the
 * logged-in user's own storeId once the request reaches it.
 */
export const tenantContextMiddleware: RequestHandler = (_req, _res, next) => {
  const initialContext: TenantContext = {
    storeId: env.defaultStoreId,
    role: null,
    userId: null,
    isPlatformAdmin: false
  };

  tenantContextStorage.run(initialContext, next);
};
