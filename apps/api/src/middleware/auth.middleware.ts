import type { RequestHandler } from "express";
import { setTenantContext } from "../context/tenant-context.js";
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
