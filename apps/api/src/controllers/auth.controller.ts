import type { RequestHandler } from "express";
import { getTenantContext } from "../context/tenant-context.js";
import { requestedStoreSlug } from "../middleware/tenant-context.middleware.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { changePassword, countryOfStore, finishLogin, registerUser, loginUser } from "../services/auth.service.js";
import { requestPasswordReset, resetPassword } from "../services/passwordReset.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import { logger } from "../utils/logger.js";
import { shopUrlOf } from "../utils/shop-url.js";

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    const result = await registerUser(req.body);

    sendSuccess(res, 201, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body, Boolean(requestedStoreSlug(req)));

    sendSuccess(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};

export const finishLoginController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Login successful", await finishLogin(req.body));
  } catch (error) {
    next(error);
  }
};

export const meController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.authUser) {
      throw new ApiError(401, "Authentication required");
    }

    // Mirrors authenticate()'s own lookup: the caller's storeId (null for
    // platform_admin) isn't necessarily the scope this lookup should run
    // under, so it bypasses tenant scoping and matches strictly by _id.
    const user = await UserModel.findById(req.authUser.userId).setOptions({ skipTenantScope: true });

    if (!user || !user.isActive) {
      throw new ApiError(401, "Authentication required");
    }

    // The admin links to the store of the person who is signed in, and speaks as people do in its country.
    const store = user.storeId && user.role !== "customer" ? await StoreModel.findById(user.storeId).select("slug ownAddress") : null;

    sendSuccess(res, 200, "Authenticated user fetched successfully", {
      user: { ...user.toSafeUser(), ...(store ? { storeSlug: store.slug, storeCountry: await countryOfStore(user.storeId), ...(store.ownAddress?.liveSince ? { storeAddress: shopUrlOf(store) } : {}) } : {}) },
      impersonatedBy: req.authUser.impersonatedBy ?? null
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPasswordController: RequestHandler = (req, res, next) => {
  const storeId = getTenantContext()?.storeId;

  if (!storeId) {
    next(new ApiError(400, "Store context required"));
    return;
  }

  // Not awaited: a reply that took longer for real accounts would reveal which emails exist.
  void requestPasswordReset(req.body.email, storeId).catch((error: unknown) => {
    logger.error("Password reset request failed", { error: error instanceof Error ? error.message : String(error) });
  });

  sendSuccess(res, 200, "If an account exists for that email, a reset link is on its way", { requested: true });
};

export const resetPasswordController: RequestHandler = async (req, res, next) => {
  try {
    await resetPassword(req.body.token, req.body.password);

    sendSuccess(res, 200, "Password updated. Please sign in", { reset: true });
  } catch (error) {
    next(error);
  }
};

export const changePasswordController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.authUser) throw new ApiError(401, "Authentication required");
    if (req.authUser.impersonatedBy) throw new ApiError(403, "Only the person themself can change this password");

    sendSuccess(res, 200, "Your password was changed", await changePassword(req.authUser.userId, req.body, req.authUser.sessionId));
  } catch (error) {
    next(error);
  }
};
