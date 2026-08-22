import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { tenantContextStorage, type TenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";

const storeSlugHeader = "x-store-slug";

/**
 * Seeds a tenant context for every request. If the caller (the storefront's
 * subdomain-resolution middleware) sent an X-Store-Slug header, that store wins;
 * an unknown/inactive slug resolves to no store rather than silently falling
 * back, so tenant-scoped routes fail closed instead of leaking another store's
 * data to the wrong domain. With no header at all, falls back to
 * DEFAULT_STORE_ID exactly as before — this is what keeps unauthenticated admin
 * calls and single-store deployments working unmodified.
 * `authenticate` overwrites this with the logged-in user's own storeId once the
 * request reaches it.
 */
export const tenantContextMiddleware: RequestHandler = async (req, _res, next) => {
  try {
    const slugHeader = req.headers[storeSlugHeader];
    const slug = Array.isArray(slugHeader) ? slugHeader[0] : slugHeader;

    let storeId = env.defaultStoreId;

    if (slug) {
      const store = await StoreModel.findOne({ slug, status: "active" }).select("_id");
      storeId = store ? store._id.toString() : null;
    }

    const initialContext: TenantContext = {
      storeId,
      role: null,
      userId: null,
      isPlatformAdmin: false
    };

    tenantContextStorage.run(initialContext, next);
  } catch (error) {
    next(error);
  }
};
