import type { RequestHandler } from "express";
import { setTenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { verifyAuthToken } from "../utils/jwt.js";

const readBearerToken = (authorizationHeader?: string) => {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authorizationHeader.slice("Bearer ".length);
};

/**
 * Verifies the bearer token and resolves the acting user, throwing ApiError
 * on any failure. Shared by `authenticate` (fails the request) and
 * `optionalAuthenticate` (fails open to anonymous) so both apply the exact
 * same checks — token validity, active user, active store — with only their
 * failure handling differing.
 */
const resolveAuthenticatedUser = async (req: Parameters<RequestHandler>[0]) => {
  const token = readBearerToken(req.headers.authorization);

  if (!token) {
    throw new ApiError(401, "Authentication required");
  }

  const payload = verifyAuthToken(token);
  const user = await UserModel.findById(payload.userId)
    .select("_id email role staffTier isActive storeId")
    .setOptions({ skipTenantScope: true });

  if (!user || !user.isActive) {
    throw new ApiError(401, "Authentication required");
  }

  const storeId = user.storeId ? String(user.storeId) : null;

  if (storeId) {
    // A store's own admins/customers must lose access the moment it's
    // suspended — not just be blocked from new subdomain resolution. JWTs
    // carry storeId directly, so this check is the only thing standing
    // between a suspended store and a still-valid existing session.
    const store = await StoreModel.findById(storeId).select("status");

    if (!store || store.status !== "active") {
      throw new ApiError(403, "This store is not currently active");
    }
  }

  return {
    role: user.role,
    staffTier: user.staffTier ?? null,
    userId: user.id,
    email: user.email,
    storeId,
    impersonatedBy: payload.impersonatedBy ?? null
  };
};

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const authUser = await resolveAuthenticatedUser(req);

    req.authUser = authUser;
    setTenantContext({
      storeId: authUser.storeId,
      role: authUser.role,
      userId: authUser.userId,
      isPlatformAdmin: authUser.role === "platform_admin"
    });

    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, "Authentication required"));
  }
};

/**
 * Same checks as `authenticate`, but never rejects the request — routes
 * using this stay reachable by anonymous storefront traffic (tenant-scoped
 * by `x-store-slug` alone, see tenant-context.middleware.ts). If a valid
 * admin session's bearer token IS present, its JWT-derived storeId overrides
 * that slug-based context instead, which is what makes list endpoints like
 * GET /api/products correct for both an anonymous storefront visitor *and*
 * a logged-in store admin browsing their own catalog (the admin app never
 * sends x-store-slug, only Authorization).
 */
export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  try {
    const authUser = await resolveAuthenticatedUser(req);

    req.authUser = authUser;
    setTenantContext({
      storeId: authUser.storeId,
      role: authUser.role,
      userId: authUser.userId,
      isPlatformAdmin: authUser.role === "platform_admin"
    });
  } catch {
    // No/invalid token — leave the x-store-slug-derived context from
    // tenantContextMiddleware untouched and continue as anonymous.
  }

  next();
};
