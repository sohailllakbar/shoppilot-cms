import type { Request, RequestHandler } from "express";
import {
  createPageSection,
  deletePageSection,
  getPageSectionById,
  listActivePageSections,
  listPageSections,
  reorderPageSections,
  updatePageSection,
  updatePageSectionStatus
} from "../services/pageSection.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListActivePageSectionsQuery, ListPageSectionsQuery } from "../validations/pageSection.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;
  if (!id) throw new ApiError(400, "Invalid page section ID");
  return id;
};

export const createPageSectionController: RequestHandler = async (req, res, next) => {
  try {
    const section = await createPageSection(req.body, readAuthUserId(req));
    sendSuccess(res, 201, "Page section created successfully", { section });
  } catch (error) {
    next(error);
  }
};

export const listPageSectionsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listPageSections(req.query as unknown as ListPageSectionsQuery);
    sendSuccess(res, 200, "Page sections fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listActivePageSectionsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listActivePageSections(req.query as unknown as ListActivePageSectionsQuery);
    sendSuccess(res, 200, "Active page sections fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const reorderPageSectionsController: RequestHandler = async (req, res, next) => {
  try {
    const sections = await reorderPageSections(req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Page sections reordered successfully", { sections });
  } catch (error) {
    next(error);
  }
};

export const getPageSectionByIdController: RequestHandler = async (req, res, next) => {
  try {
    const section = await getPageSectionById(readIdParam(req));
    sendSuccess(res, 200, "Page section fetched successfully", { section });
  } catch (error) {
    next(error);
  }
};

export const updatePageSectionController: RequestHandler = async (req, res, next) => {
  try {
    const section = await updatePageSection(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Page section updated successfully", { section });
  } catch (error) {
    next(error);
  }
};

export const updatePageSectionStatusController: RequestHandler = async (req, res, next) => {
  try {
    const section = await updatePageSectionStatus(readIdParam(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Page section status updated successfully", { section });
  } catch (error) {
    next(error);
  }
};

export const deletePageSectionController: RequestHandler = async (req, res, next) => {
  try {
    await deletePageSection(readIdParam(req));
    sendSuccess(res, 200, "Page section deleted successfully");
  } catch (error) {
    next(error);
  }
};
