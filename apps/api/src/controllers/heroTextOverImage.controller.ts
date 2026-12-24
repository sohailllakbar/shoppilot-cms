import type { Request, RequestHandler } from "express";
import {
  discardTextOverImageDraft,
  getTextOverImage,
  listTextOverImageVersions,
  publishTextOverImage,
  restoreTextOverImageVersion,
  saveTextOverImageDraft
} from "../services/heroTextOverImage.service.js";
import { listSiteImages } from "../services/siteImages.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readPageKey = (req: Request) => req.params.pageKey || "home";

export const getTextOverImageController: RequestHandler = async (req, res, next) => {
  try {
    const state = await getTextOverImage(readPageKey(req));
    sendSuccess(res, 200, "Text Over Image hero fetched successfully", state);
  } catch (error) {
    next(error);
  }
};

export const saveTextOverImageDraftController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await saveTextOverImageDraft(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Draft saved", state);
  } catch (error) {
    next(error);
  }
};

export const publishTextOverImageController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await publishTextOverImage(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Hero published", state);
  } catch (error) {
    next(error);
  }
};

export const discardTextOverImageDraftController: RequestHandler = async (req, res, next) => {
  try {
    const state = await discardTextOverImageDraft(readPageKey(req), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Draft discarded", state);
  } catch (error) {
    next(error);
  }
};

export const listSiteImagesController: RequestHandler = async (_req, res, next) => {
  try {
    const images = await listSiteImages();
    sendSuccess(res, 200, "Site images fetched successfully", { images });
  } catch (error) {
    next(error);
  }
};

export const listTextOverImageVersionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Published versions fetched successfully", await listTextOverImageVersions(readPageKey(req)));
  } catch (error) {
    next(error);
  }
};

export const restoreTextOverImageVersionController: RequestHandler = async (req, res, next) => {
  try {
    const state = await restoreTextOverImageVersion(readPageKey(req), String(req.params.versionId), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Version loaded into your draft", state);
  } catch (error) {
    next(error);
  }
};
