import type { RequestHandler } from "express";
import type { UserRole } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";

export const authorizeRoles =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.authUser) {
      next(new ApiError(401, "Authentication required"));
      return;
    }

    if (!roles.includes(req.authUser.role)) {
      next(new ApiError(403, "Insufficient permissions"));
      return;
    }

    next();
  };
