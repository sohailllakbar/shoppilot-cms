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

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const token = readBearerToken(req.headers.authorization);

    if (!token) {
      throw new ApiError(401, "Authentication required");
    }

    const payload = verifyAuthToken(token);
    const user = await UserModel.findById(payload.userId)
      .select("_id role isActive storeId")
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

    req.authUser = {
      role: user.role,
      userId: user.id,
      storeId
    };

    setTenantContext({
      storeId,
      role: user.role,
      userId: user.id,
      isPlatformAdmin: user.role === "platform_admin"
    });

    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, "Authentication required"));
  }
};
