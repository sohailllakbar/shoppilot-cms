import type { Request, RequestHandler } from "express";
import {
  createPage,
  deletePage,
  getPageById,
  getPageBySlug,
  listPages,
  updatePage,
  updatePageStatus
} from "../services/page.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListPagesQuery } from "../validations/page.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid page ID");
  }

  return id;
};

const readSlugParam = (req: Request) => {
  const slug = req.params.slug;

  if (!slug) {
    throw new ApiError(400, "Page slug is required");
  }

  return slug;
};

export const createPageController: RequestHandler = async (req, res, next) => {
  try {
    const page = await createPage(req.body, readAuthUserId(req));

    sendSuccess(res, 201, "Page created successfully", { page });
  } catch (error) {
    next(error);
  }
};

export const listPagesController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listPages(req.query as unknown as ListPagesQuery);

    sendSuccess(res, 200, "Pages fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getPageByIdController: RequestHandler = async (req, res, next) => {
  try {
    const page = await getPageById(readIdParam(req));

    sendSuccess(res, 200, "Page fetched successfully", { page });
  } catch (error) {
    next(error);
  }
};

export const getPageBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const page = await getPageBySlug(readSlugParam(req));

    sendSuccess(res, 200, "Page fetched successfully", { page });
  } catch (error) {
    next(error);
  }
};

export const updatePageController: RequestHandler = async (req, res, next) => {
  try {
    const page = await updatePage(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Page updated successfully", { page });
  } catch (error) {
    next(error);
  }
};

export const updatePageStatusController: RequestHandler = async (req, res, next) => {
  try {
    const page = await updatePageStatus(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Page status updated successfully", { page });
  } catch (error) {
    next(error);
  }
};

export const deletePageController: RequestHandler = async (req, res, next) => {
  try {
    await deletePage(readIdParam(req));

    sendSuccess(res, 200, "Page deleted successfully");
  } catch (error) {
    next(error);
  }
};
