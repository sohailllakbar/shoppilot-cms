import type { Request, RequestHandler } from "express";
import {
  createCategory,
  deleteCategory,
  getCategoryById,
  getCategorySummary,
  listCategories,
  updateCategory
} from "../services/category.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListCategoriesQuery } from "../validators/category.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid id");
  }

  return id;
};

export const createCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await createCategory(req.body, {
      userId: readAuthUserId(req)
    });

    sendSuccess(res, 201, "Category created successfully", { category });
  } catch (error) {
    next(error);
  }
};

export const listCategoriesController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listCategories(req.query as unknown as ListCategoriesQuery);

    sendSuccess(res, 200, "Categories fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const categorySummaryController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getCategorySummary();

    sendSuccess(res, 200, "Category summary fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await getCategoryById(readIdParam(req));

    sendSuccess(res, 200, "Category fetched successfully", { category });
  } catch (error) {
    next(error);
  }
};

export const updateCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await updateCategory(readIdParam(req), req.body, {
      userId: readAuthUserId(req)
    });

    sendSuccess(res, 200, "Category updated successfully", { category });
  } catch (error) {
    next(error);
  }
};

export const deleteCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await deleteCategory(readIdParam(req));

    sendSuccess(res, 200, "Category deleted successfully", { category });
  } catch (error) {
    next(error);
  }
};
