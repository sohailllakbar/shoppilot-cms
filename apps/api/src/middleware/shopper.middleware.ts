import type { Request, RequestHandler } from "express";
import { Types } from "mongoose";
import { getTenantContext } from "../context/tenant-context.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { readGuestToken, signGuestToken } from "../utils/jwt.js";
import { authenticate, readBearerToken, toAuthError } from "./auth.middleware.js";

/**
 * For the bag and checkout, which work with or without an account. A signed-in user passes the same
 * checks as everywhere else; a guest is known only by the signed token their browser received with
 * their first item, and only in the store that issued it.
 */
const shopper = (canStartBag: boolean): RequestHandler => async (req, res, next) => {
  try {
    const token = readBearerToken(req.headers.authorization);
    const guest = token ? readGuestToken(token) : null;

    if (token && !guest) {
      await authenticate(req, res, (error?: unknown) => {
        if (error) return next(error);
        req.shopper = { id: req.authUser!.userId, isGuest: false };
        next();
      });
      return;
    }

    const storeId = getTenantContext()?.storeId;
    if (!storeId || (guest ? guest.storeId !== storeId : !canStartBag)) throw new ApiError(401, "Authentication required");

    // The DEFAULT_STORE_ID fallback is not filtered by status, so check it here as signing in does.
    const store = await StoreModel.findById(storeId).select("status");
    if (!store || store.status !== "active") throw new ApiError(403, "This store is not currently active");

    const id = guest?.guestId ?? new Types.ObjectId().toString();
    req.shopper = { id, isGuest: true, ...(guest ? {} : { newGuestToken: signGuestToken({ guestId: id, storeId }) }) };
    next();
  } catch (error) {
    next(toAuthError(error));
  }
};

export const identifyShopper = shopper(false);

/** Also lets a first-time visitor in, with a new bag. */
export const identifyOrStartShopper = shopper(true);

export const readShopper = (req: Request) => {
  if (!req.shopper) throw new ApiError(401, "Authentication required");
  return req.shopper;
};
