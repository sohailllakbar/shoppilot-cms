import type { Request, RequestHandler } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct
} from "../services/product.service.js";
import { ApiError } from "../utils/api-error.js";
import type { ListProductsQuery } from "../validators/product.validation.js";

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

export const createProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await createProduct(req.body, {
      userId: readAuthUserId(req)
    });

    res.status(201).json({
      product
    });
  } catch (error) {
    next(error);
  }
};

export const listProductsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listProducts(req.query as unknown as ListProductsQuery);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await getProductById(readIdParam(req));

    res.status(200).json({
      product
    });
  } catch (error) {
    next(error);
  }
};

export const updateProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await updateProduct(readIdParam(req), req.body, {
      userId: readAuthUserId(req)
    });

    res.status(200).json({
      product
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await deleteProduct(readIdParam(req));

    res.status(200).json({
      product
    });
  } catch (error) {
    next(error);
  }
};
