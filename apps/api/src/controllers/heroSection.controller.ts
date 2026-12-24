import type { Request, RequestHandler } from "express";
import { getHeroSectionForEditing, getPublicHeroSection, updateHeroSection } from "../services/heroSection.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readPageKey = (req: Request) => req.params.pageKey || "home";

export const getHeroSectionController: RequestHandler = async (req, res, next) => {
  try {
    // Admin-editing view: startDate/endDate come back as the local
    // "YYYY-MM-DD" the merchant chose, not the raw stored boundary instant
    // (see getHeroSectionForEditing).
    const hero = await getHeroSectionForEditing(readPageKey(req));
    sendSuccess(res, 200, "Hero section fetched successfully", { hero });
  } catch (error) {
    next(error);
  }
};

export const updateHeroSectionController: RequestHandler = async (req, res, next) => {
  try {
    const hero = await updateHeroSection(readPageKey(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Hero section updated successfully", { hero });
  } catch (error) {
    next(error);
  }
};

export const getPublicHeroSectionController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getPublicHeroSection(readPageKey(req));
    sendSuccess(res, 200, "Hero section fetched successfully", result);
  } catch (error) {
    next(error);
  }
};
