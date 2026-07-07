import type { Request, RequestHandler } from "express";
import {
  createAnnouncementItem,
  deleteAnnouncementItem,
  getAnnouncementBarSettings,
  getAnnouncementItemById,
  getPublicAnnouncementBar,
  listAnnouncementItems,
  reorderAnnouncementItems,
  resetAnnouncementBarSettings,
  updateAnnouncementBarSettings,
  updateAnnouncementItem,
  updateAnnouncementItemStatus
} from "../services/announcementBar.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListAnnouncementItemsQuery } from "../validations/announcementBar.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid announcement ID");
  }

  return id;
};

export const getAnnouncementBarSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    const settings = await getAnnouncementBarSettings();
    sendSuccess(res, 200, "Announcement settings fetched successfully", { settings });
  } catch (error) {
    next(error);
  }
};

export const updateAnnouncementBarSettingsController: RequestHandler = async (req, res, next) => {
  try {
    const settings = await updateAnnouncementBarSettings(req.body);
    sendSuccess(res, 200, "Announcement settings saved successfully", { settings });
  } catch (error) {
    next(error);
  }
};

export const resetAnnouncementBarSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    const settings = await resetAnnouncementBarSettings();
    sendSuccess(res, 200, "Announcement settings reset successfully", { settings });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncementItemController: RequestHandler = async (req, res, next) => {
  try {
    const item = await createAnnouncementItem(req.body, readAuthUserId(req));
    sendSuccess(res, 201, "Announcement created successfully", { item });
  } catch (error) {
    next(error);
  }
};

export const listAnnouncementItemsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listAnnouncementItems(req.query as unknown as ListAnnouncementItemsQuery);
    sendSuccess(res, 200, "Announcements fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getAnnouncementItemController: RequestHandler = async (req, res, next) => {
  try {
    const item = await getAnnouncementItemById(readIdParam(req));
    sendSuccess(res, 200, "Announcement fetched successfully", { item });
  } catch (error) {
    next(error);
  }
};

export const updateAnnouncementItemController: RequestHandler = async (req, res, next) => {
  try {
    const item = await updateAnnouncementItem(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Announcement updated successfully", { item });
  } catch (error) {
    next(error);
  }
};

export const updateAnnouncementItemStatusController: RequestHandler = async (req, res, next) => {
  try {
    const item = await updateAnnouncementItemStatus(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Announcement status updated successfully", { item });
  } catch (error) {
    next(error);
  }
};

export const reorderAnnouncementItemsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await reorderAnnouncementItems(req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Announcement order updated successfully", result);
  } catch (error) {
    next(error);
  }
};

export const deleteAnnouncementItemController: RequestHandler = async (req, res, next) => {
  try {
    await deleteAnnouncementItem(readIdParam(req));
    sendSuccess(res, 200, "Announcement deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const getPublicAnnouncementBarController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getPublicAnnouncementBar();
    sendSuccess(res, 200, "Announcement bar fetched successfully", result);
  } catch (error) {
    next(error);
  }
};
