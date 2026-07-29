import type { Request, RequestHandler } from "express";
import {
  createStore,
  createStoreAdmin,
  deleteStore,
  getStoreBySlug,
  getStoreOverview,
  listStores,
  resetStoreAdminPassword,
  updateStore
} from "../services/store.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListStoresQuery } from "../validators/store.validation.js";

const readSlugParam = (req: Request) => {
  const slug = req.params.slug;

  if (!slug) {
    throw new ApiError(400, "Invalid slug");
  }

  return slug;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid id");
  }

  return id;
};

const readAdminIdParam = (req: Request) => {
  const adminId = req.params.adminId;

  if (!adminId) {
    throw new ApiError(400, "Invalid admin id");
  }

  return adminId;
};

export const createStoreController: RequestHandler = async (req, res, next) => {
  try {
    const store = await createStore(req.body);

    sendSuccess(res, 201, "Store created successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const listStoresController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listStores(req.query as unknown as ListStoresQuery);

    sendSuccess(res, 200, "Stores fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getStoreBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const store = await getStoreBySlug(readSlugParam(req));

    sendSuccess(res, 200, "Store fetched successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const createStoreAdminController: RequestHandler = async (req, res, next) => {
  try {
    const admin = await createStoreAdmin(readIdParam(req), req.body);

    sendSuccess(res, 201, "Store admin created successfully", { admin });
  } catch (error) {
    next(error);
  }
};

export const getStoreOverviewController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getStoreOverview(readIdParam(req));

    sendSuccess(res, 200, "Store overview fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const updateStoreController: RequestHandler = async (req, res, next) => {
  try {
    const store = await updateStore(readIdParam(req), req.body);

    sendSuccess(res, 200, "Store updated successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const deleteStoreController: RequestHandler = async (req, res, next) => {
  try {
    await deleteStore(readIdParam(req), req.body);

    sendSuccess(res, 200, "Store deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const resetStoreAdminPasswordController: RequestHandler = async (req, res, next) => {
  try {
    const result = await resetStoreAdminPassword(readIdParam(req), readAdminIdParam(req));

    sendSuccess(res, 200, "Store admin password reset successfully", result);
  } catch (error) {
    next(error);
  }
};
