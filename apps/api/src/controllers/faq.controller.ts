import type { Request, RequestHandler } from "express";
import {
  createFAQ,
  deleteFAQ,
  getFAQById,
  listActiveFAQs,
  listFAQs,
  updateFAQ,
  updateFAQStatus
} from "../services/faq.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListActiveFAQsQuery, ListFAQsQuery } from "../validations/faq.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid FAQ ID");
  }

  return id;
};

export const createFAQController: RequestHandler = async (req, res, next) => {
  try {
    const faq = await createFAQ(req.body, readAuthUserId(req));

    sendSuccess(res, 201, "FAQ created successfully", { faq });
  } catch (error) {
    next(error);
  }
};

export const listFAQsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listFAQs(req.query as unknown as ListFAQsQuery);

    sendSuccess(res, 200, "FAQs fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listActiveFAQsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listActiveFAQs(req.query as unknown as ListActiveFAQsQuery);

    sendSuccess(res, 200, "Active FAQs fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getFAQByIdController: RequestHandler = async (req, res, next) => {
  try {
    const faq = await getFAQById(readIdParam(req));

    sendSuccess(res, 200, "FAQ fetched successfully", { faq });
  } catch (error) {
    next(error);
  }
};

export const updateFAQController: RequestHandler = async (req, res, next) => {
  try {
    const faq = await updateFAQ(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "FAQ updated successfully", { faq });
  } catch (error) {
    next(error);
  }
};

export const updateFAQStatusController: RequestHandler = async (req, res, next) => {
  try {
    const faq = await updateFAQStatus(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "FAQ status updated successfully", { faq });
  } catch (error) {
    next(error);
  }
};

export const deleteFAQController: RequestHandler = async (req, res, next) => {
  try {
    await deleteFAQ(readIdParam(req));

    sendSuccess(res, 200, "FAQ deleted successfully");
  } catch (error) {
    next(error);
  }
};
