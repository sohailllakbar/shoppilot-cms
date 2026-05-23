import type { Request, RequestHandler } from "express";
import {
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
