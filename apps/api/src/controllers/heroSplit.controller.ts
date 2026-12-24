import type { Request, RequestHandler } from "express";
import { discardSplitDraft, getSplit, listSplitVersions, publishSplit, restoreSplitVersion, saveSplitDraft } from "../services/heroSplit.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readPageKey = (req: Request) => req.params.pageKey || "home";

export const getSplitController: RequestHandler = async (req, res, next) => {
  try {
    const state = await getSplit(readPageKey(req));
    sendSuccess(res, 200, "Split hero fetched successfully", state);
  } catch (error) {
    next(error);
  }
};

export const saveSplitDraftController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await saveSplitDraft(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Draft saved", state);
  } catch (error) {
    next(error);
  }
};

export const publishSplitController: RequestHandler = async (req, res, next) => {
  try {
    const { config, expectedRevision } = req.body;
    const state = await publishSplit(readPageKey(req), config, readAuthUserId(req), expectedRevision);
    sendSuccess(res, 200, "Hero published", state);
  } catch (error) {
    next(error);
  }
};

export const discardSplitDraftController: RequestHandler = async (req, res, next) => {
  try {
    const state = await discardSplitDraft(readPageKey(req), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Draft discarded", state);
  } catch (error) {
    next(error);
  }
};

export const listSplitVersionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Published versions fetched successfully", await listSplitVersions(readPageKey(req)));
  } catch (error) {
    next(error);
  }
};

export const restoreSplitVersionController: RequestHandler = async (req, res, next) => {
  try {
    const state = await restoreSplitVersion(readPageKey(req), String(req.params.versionId), readAuthUserId(req), req.body?.expectedRevision);
    sendSuccess(res, 200, "Version loaded into your draft", state);
  } catch (error) {
    next(error);
  }
};
