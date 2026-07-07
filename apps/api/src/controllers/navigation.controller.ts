import type { Request, RequestHandler } from "express";
import {
  createNavigationItem,
  deleteNavigationItem,
  getNavigationItemById,
  listActiveNavigationItems,
  listNavigationItems,
  updateNavigationItem,
  updateNavigationItemStatus
} from "../services/navigation.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListActiveNavigationQuery, ListNavigationItemsQuery } from "../validations/navigation.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;
  if (!id) throw new ApiError(400, "Invalid navigation item ID");
  return id;
};

export const createNavigationItemController: RequestHandler = async (req, res, next) => {
  try {
    const navigationItem = await createNavigationItem(req.body, readAuthUserId(req));
    sendSuccess(res, 201, "Navigation item created successfully", { navigationItem });
  } catch (error) {
    next(error);
  }
};

export const listNavigationItemsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listNavigationItems(req.query as unknown as ListNavigationItemsQuery);
    sendSuccess(res, 200, "Navigation items fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listActiveNavigationItemsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listActiveNavigationItems(req.query as unknown as ListActiveNavigationQuery);
    sendSuccess(res, 200, "Active navigation items fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getNavigationItemByIdController: RequestHandler = async (req, res, next) => {
  try {
    const navigationItem = await getNavigationItemById(readIdParam(req));
    sendSuccess(res, 200, "Navigation item fetched successfully", { navigationItem });
  } catch (error) {
    next(error);
  }
};

export const updateNavigationItemController: RequestHandler = async (req, res, next) => {
  try {
    const navigationItem = await updateNavigationItem(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Navigation item updated successfully", { navigationItem });
  } catch (error) {
    next(error);
  }
};

export const updateNavigationItemStatusController: RequestHandler = async (req, res, next) => {
  try {
    const navigationItem = await updateNavigationItemStatus(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Navigation item status updated successfully", { navigationItem });
  } catch (error) {
    next(error);
  }
};

export const deleteNavigationItemController: RequestHandler = async (req, res, next) => {
  try {
    await deleteNavigationItem(readIdParam(req));
    sendSuccess(res, 200, "Navigation item deleted successfully");
  } catch (error) {
    next(error);
  }
};
