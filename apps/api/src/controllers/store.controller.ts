import type { Request, RequestHandler } from "express";
import { createStore, createStoreAdmin, getStoreBySlug, listStores } from "../services/store.service.js";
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
