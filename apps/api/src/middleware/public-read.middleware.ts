import type { Request, RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";

export const isStaff = (req: Request) => req.authUser?.role === "store_admin" || req.authUser?.role === "super_admin";

/**
 * For lists that shoppers and staff share: whatever filter a visitor asks for, they only
 * ever get live content. Run after `optionalAuthenticate` and `validate`.
 */
export const liveContentOnly = (filter: Record<string, unknown>): RequestHandler => (req, _res, next) => {
  if (!isStaff(req)) Object.assign(req.query, filter);
  next();
};

/** For lookups by id, which only the admin uses and which return hidden records too. */
export const staffOnly: RequestHandler = (req, _res, next) => {
  if (!req.authUser) {
    next(new ApiError(401, "Authentication required"));
    return;
  }

  next(isStaff(req) ? undefined : new ApiError(403, "You do not have permission to access this resource"));
};
