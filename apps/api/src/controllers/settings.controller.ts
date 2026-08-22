import type { Request, RequestHandler } from "express";
import { requireStoreId } from "../context/tenant-context.js";
import { getPlanUsage } from "../services/plan-limit.service.js";
import {
  dismissOnboarding,
  getStoreSettings,
  resetStoreSettings,
  updateStoreSettings
} from "../services/settings.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

export const getStoreSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    const settings = await getStoreSettings();

    sendSuccess(res, 200, "Store settings fetched successfully", { settings });
  } catch (error) {
    next(error);
  }
};

export const updateStoreSettingsController: RequestHandler = async (req, res, next) => {
  try {
    const settings = await updateStoreSettings(req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Store settings updated successfully", { settings });
  } catch (error) {
    next(error);
  }
};

export const resetStoreSettingsController: RequestHandler = async (req, res, next) => {
  try {
    const settings = await resetStoreSettings(readAuthUserId(req));

    sendSuccess(res, 200, "Store settings reset successfully", { settings });
  } catch (error) {
    next(error);
  }
};

/**
 * The requesting store admin's own plan usage — same data the platform
 * console already shows a platform_admin for any store
 * (platform.service.ts / plan-limit.service.ts), but reachable by the
 * store's own staff for their own store, resolved from their JWT's storeId
 * rather than a URL param, so there is no way to ask for another store's
 * usage through this route.
 */
export const getPlanUsageController: RequestHandler = async (_req, res, next) => {
  try {
    const usage = await getPlanUsage(requireStoreId());

    sendSuccess(res, 200, "Plan usage fetched successfully", usage);
  } catch (error) {
    next(error);
  }
};

export const dismissOnboardingController: RequestHandler = async (req, res, next) => {
  try {
    const settings = await dismissOnboarding(readAuthUserId(req));

    sendSuccess(res, 200, "Onboarding checklist dismissed", { settings });
  } catch (error) {
    next(error);
  }
};
