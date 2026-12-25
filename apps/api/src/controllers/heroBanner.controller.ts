import type { Request, RequestHandler } from "express";
import { discardBannerDraft, getBanner, listBannerVersions, publishBanner, restoreBannerVersion, saveBannerDraft } from "../services/heroBanner.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readPageKey = (req: Request) => req.params.pageKey || "home";

export const getBannerController: RequestHandler = async (req, res, next) => {
  try {
    const state = await getBanner(readPageKey(req));
    sendSuccess(res, 200, "Banner hero fetched successfully", state);
  } catch (error) {
    next(error);
  }
};

export const saveBannerDraftController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await saveBannerDraft(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Draft saved", state);
  } catch (error) {
    next(error);
  }
};

export const publishBannerController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await publishBanner(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Hero published", state);
  } catch (error) {
    next(error);
  }
};

export const discardBannerDraftController: RequestHandler = async (req, res, next) => {
  try {
    const state = await discardBannerDraft(readPageKey(req), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Draft discarded", state);
  } catch (error) {
    next(error);
  }
};

export const listBannerVersionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Published versions fetched successfully", await listBannerVersions(readPageKey(req)));
  } catch (error) {
    next(error);
  }
};

export const restoreBannerVersionController: RequestHandler = async (req, res, next) => {
  try {
    const state = await restoreBannerVersion(readPageKey(req), String(req.params.versionId), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Version loaded into your draft", state);
  } catch (error) {
    next(error);
  }
};
