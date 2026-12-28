import type { Request, RequestHandler } from "express";
import {
  createProduct,
  deleteProduct,
  getLiveProductBySlug,
  getProductById,
  getProductFilters,
  listProducts,
  updateProduct
} from "../services/product.service.js";
import { articlesAbout } from "../services/article.service.js";
import { takeSamplesAway } from "../services/design.service.js";
import { changeSeveralProducts, deleteSeveralProducts } from "../services/severalProducts.service.js";
import { isStaff } from "../middleware/public-read.middleware.js";
import { ApiError } from "../utils/api-error.js";
import { getLiveSets, getOffersOf } from "../services/offer.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListProductsQuery, ProductFiltersQuery } from "../validators/product.validation.js";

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

    sendSuccess(res, 201, "Product created successfully", { product });
  } catch (error) {
    next(error);
  }
};

export const listProductsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listProducts(req.query as unknown as ListProductsQuery, { forTeam: isStaff(req) });

    sendSuccess(res, 200, "Products fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await getProductById(readIdParam(req));

    sendSuccess(res, 200, "Product fetched successfully", { product });
  } catch (error) {
    next(error);
  }
};

export const getProductFiltersController: RequestHandler = async (req, res, next) => {
  try {
    const filters = await getProductFilters(req.query as unknown as ProductFiltersQuery);

    sendSuccess(res, 200, "Product filters fetched successfully", { filters });
  } catch (error) {
    next(error);
  }
};

const readOffersOfProduct = async (product: Awaited<ReturnType<typeof getLiveProductBySlug>>) => {
  const [sets, offers] = await Promise.all([getLiveSets(product.id), getOffersOf(product)]);
  return { sets, offers };
};

export const getProductBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const product = await getLiveProductBySlug(req.params.slug ?? "");
    const [offers, articles] = await Promise.all([readOffersOfProduct(product), articlesAbout(product._id)]);

    sendSuccess(res, 200, "Product fetched successfully", { product, ...offers, articles });
  } catch (error) {
    next(error);
  }
};

export const updateProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await updateProduct(readIdParam(req), req.body, {
      userId: readAuthUserId(req)
    });

    sendSuccess(res, 200, "Product updated successfully", { product });
  } catch (error) {
    next(error);
  }
};

export const changeSeveralProductsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "The products are changed", await changeSeveralProducts(req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const deleteSeveralProductsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "The products are deleted", await deleteSeveralProducts(req.body.ids));
  } catch (error) {
    next(error);
  }
};

export const removeSampleProductsController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "The sample products are gone", await takeSamplesAway());
  } catch (error) {
    next(error);
  }
};

export const deleteProductController: RequestHandler = async (req, res, next) => {
  try {
    const product = await deleteProduct(readIdParam(req));

    sendSuccess(res, 200, "Product deleted successfully", { product });
  } catch (error) {
    next(error);
  }
};
