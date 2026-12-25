import type { Request, RequestHandler } from "express";
import { discardSliderDraft, getSlider, listSliderVersions, publishSlider, restoreSliderVersion, saveSliderDraft } from "../services/heroSlider.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readPageKey = (req: Request) => req.params.pageKey || "home";

export const getSliderController: RequestHandler = async (req, res, next) => {
  try {
    const state = await getSlider(readPageKey(req));
    sendSuccess(res, 200, "Slider hero fetched successfully", state);
  } catch (error) {
    next(error);
  }
};

export const saveSliderDraftController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await saveSliderDraft(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Draft saved", state);
  } catch (error) {
    next(error);
  }
};

export const publishSliderController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await publishSlider(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Hero published", state);
  } catch (error) {
    next(error);
  }
};

export const discardSliderDraftController: RequestHandler = async (req, res, next) => {
  try {
    const state = await discardSliderDraft(readPageKey(req), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Draft discarded", state);
  } catch (error) {
    next(error);
  }
};

export const listSliderVersionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Published versions fetched successfully", await listSliderVersions(readPageKey(req)));
  } catch (error) {
    next(error);
  }
};

export const restoreSliderVersionController: RequestHandler = async (req, res, next) => {
  try {
    const state = await restoreSliderVersion(readPageKey(req), String(req.params.versionId), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Version loaded into your draft", state);
  } catch (error) {
    next(error);
  }
};
