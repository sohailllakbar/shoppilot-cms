import type { Request, RequestHandler } from "express";
import { createCollection, deleteCollection, getCollectionById, getCollectionBySlugWithProducts, listCollections, updateCollection } from "../services/collection.service.js";
import { applySales } from "../services/sale.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { GetCollectionBySlugQuery, ListCollectionsQuery } from "../validators/collection.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;
  if (!id) throw new ApiError(400, "Invalid collection ID");
  return id;
};

export const createCollectionController: RequestHandler = async (req, res, next) => {
  try {
    const collection = await createCollection(req.body, { userId: readAuthUserId(req) });
    sendSuccess(res, 201, "Collection created successfully", { collection });
  } catch (error) {
    next(error);
  }
};

export const listCollectionsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listCollections(req.query as unknown as ListCollectionsQuery, Boolean(req.authUser && req.authUser.role !== "customer"));
    sendSuccess(res, 200, "Collections fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getCollectionController: RequestHandler = async (req, res, next) => {
  try {
    const collection = await getCollectionById(readIdParam(req));
    sendSuccess(res, 200, "Collection fetched successfully", { collection });
  } catch (error) {
    next(error);
  }
};

export const getCollectionBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const slug = req.params.slug;
    if (!slug) throw new ApiError(400, "Invalid collection slug");
    const result = await getCollectionBySlugWithProducts(slug, req.query as unknown as GetCollectionBySlugQuery);
    sendSuccess(res, 200, "Collection fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const updateCollectionController: RequestHandler = async (req, res, next) => {
  try {
    const collection = await updateCollection(readIdParam(req), req.body, { userId: readAuthUserId(req) });
    // A sale on this collection now has other products in it.
    await applySales();
    sendSuccess(res, 200, "Collection updated successfully", { collection });
  } catch (error) {
    next(error);
  }
};

export const deleteCollectionController: RequestHandler = async (req, res, next) => {
  try {
    const collection = await deleteCollection(readIdParam(req));
    await applySales();
    sendSuccess(res, 200, "Collection deleted successfully", { collection });
  } catch (error) {
    next(error);
  }
};
