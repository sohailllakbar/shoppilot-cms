import type { Request, RequestHandler } from "express";
import {
  addProductToWishlist,
  clearWishlist,
  getWishlist,
  mergeIntoWishlist,
  removeProductFromWishlist
} from "../services/wishlist.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readProductIdParam = (req: Request) => {
  const productId = req.params.productId;

  if (!productId) {
    throw new ApiError(400, "Invalid product ID");
  }

  return productId;
};

export const addProductToWishlistController: RequestHandler = async (req, res, next) => {
  try {
    const wishlistItem = await addProductToWishlist(readAuthUserId(req), req.body);

    sendSuccess(res, 201, "Product added to wishlist successfully", { wishlistItem });
  } catch (error) {
    next(error);
  }
};

export const getWishlistController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getWishlist(readAuthUserId(req));

    sendSuccess(res, 200, "Wishlist fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const mergeWishlistController: RequestHandler = async (req, res, next) => {
  try {
    const result = await mergeIntoWishlist(readAuthUserId(req), req.body.products);

    sendSuccess(res, 200, "Wishlist updated successfully", result);
  } catch (error) {
    next(error);
  }
};

export const removeProductFromWishlistController: RequestHandler = async (req, res, next) => {
  try {
    await removeProductFromWishlist(readAuthUserId(req), readProductIdParam(req));

    sendSuccess(res, 200, "Product removed from wishlist successfully");
  } catch (error) {
    next(error);
  }
};

export const clearWishlistController: RequestHandler = async (req, res, next) => {
  try {
    await clearWishlist(readAuthUserId(req));

    sendSuccess(res, 200, "Wishlist cleared successfully");
  } catch (error) {
    next(error);
  }
};
