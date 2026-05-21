import type { Request, RequestHandler } from "express";
import {
  createCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  updateCategory
} from "../services/category.service.js";
import { ApiError } from "../utils/api-error.js";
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

    res.status(201).json({
      category
    });
  } catch (error) {
    next(error);
  }
};

export const listCategoriesController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listCategories(req.query as unknown as ListCategoriesQuery);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await getCategoryById(readIdParam(req));

    res.status(200).json({
      category
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await updateCategory(readIdParam(req), req.body, {
      userId: readAuthUserId(req)
    });

    res.status(200).json({
      category
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const category = await deleteCategory(readIdParam(req));

    res.status(200).json({
      category
    });
  } catch (error) {
    next(error);
  }
};
