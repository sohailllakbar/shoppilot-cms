import type { Request, RequestHandler } from "express";
import { env } from "../config/env.js";
import { tenantContextStorage, type TenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";

const storeSlugHeader = "x-store-slug";

/**
 * Which store a request is for: the header, or `?_store=` on a plain read. A header makes the browser ask
 * for permission before every new address; the address itself does not, so shoppers save a round trip.
 */
export const requestedStoreSlug = (req: Pick<Request, "method" | "headers" | "query">): string | undefined => {
  const header = req.headers[storeSlugHeader];
  const fromHeader = Array.isArray(header) ? header[0] : header;
  if (fromHeader || req.method !== "GET") return fromHeader || undefined;
  // `?_store=a&_store=b` arrives as a list. It names no store, so it must not fall back to the main one.
  const fromAddress = req.query._store;
  return fromAddress === undefined || typeof fromAddress === "string" ? fromAddress || undefined : "?";
};

/**
 * Seeds a tenant context for every request. If the caller (the storefront's
 * subdomain) named a store, that store wins;
 * an unknown/inactive slug resolves to no store rather than silently falling
 * back, so tenant-scoped routes fail closed instead of leaking another store's
 * data to the wrong domain. With no name at all, falls back to
 * DEFAULT_STORE_ID exactly as before — this is what keeps unauthenticated admin
 * calls and single-store deployments working unmodified.
 * `authenticate` overwrites this with the logged-in user's own storeId once the
 * request reaches it.
 */
export const tenantContextMiddleware: RequestHandler = async (req, _res, next) => {
  try {
    const slug = requestedStoreSlug(req);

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
