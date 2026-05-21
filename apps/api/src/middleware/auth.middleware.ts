import type { RequestHandler } from "express";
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
    const user = await UserModel.findById(payload.userId).select("_id role isActive");

    if (!user || !user.isActive) {
      throw new ApiError(401, "Authentication required");
    }

    req.authUser = {
      role: user.role,
      userId: user.id
    };

    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, "Authentication required"));
  }
};
