import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { setTenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { findSession, isSessionAlive, touchSession } from "../services/adminSession.service.js";
import { ApiError } from "../utils/api-error.js";
import { verifyAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { outageMessage } from "./error.middleware.js";

export const readBearerToken = (authorizationHeader?: string) => {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authorizationHeader.slice("Bearer ".length);
};

/**
 * Only a bad token means "sign in again". When the database cannot be reached the session may be
 * perfectly good, and answering 401 would make the admin and the storefront throw it away.
 */
export const toAuthError = (error: unknown) => {
  if (error instanceof ApiError) return error;
  if (error instanceof jwt.JsonWebTokenError || error instanceof mongoose.Error.CastError) return new ApiError(401, "Authentication required");
  logger.error("Could not check a session", { error: error instanceof Error ? error.message : String(error) });
  return new ApiError(503, outageMessage);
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
  const [user, session] = await Promise.all([
    UserModel.findById(payload.userId).select("_id email role staffTier isActive storeId passwordChangedAt sessionsEndedAt").setOptions({ skipTenantScope: true }),
    payload.sessionId ? findSession(payload.userId, payload.sessionId) : null
  ]);

  if (!user || !user.isActive) {
    throw new ApiError(401, "Authentication required");
  }

  // A password reset signs out every session that was started before it.
  if (user.passwordChangedAt && (payload.iat ?? 0) < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new ApiError(401, "Authentication required");
  }

  // Signed out from another device, or not used for two weeks.
  if (payload.sessionId) {
    if (!isSessionAlive(session)) throw new ApiError(401, "Authentication required");
    touchSession(session!);
  } else if (user.sessionsEndedAt && !payload.impersonatedBy && (payload.iat ?? 0) < Math.floor(user.sessionsEndedAt.getTime() / 1000)) {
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
    impersonatedBy: payload.impersonatedBy ?? null,
    sessionId: payload.sessionId ?? null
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
    next(toAuthError(error));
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
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.statusCode === 503) return next(authError);
    // No/invalid token — leave the x-store-slug-derived context from
    // tenantContextMiddleware untouched and continue as anonymous.
  }

  next();
};
