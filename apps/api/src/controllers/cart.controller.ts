import type { Request, RequestHandler } from "express";
import {
  addProductToCart,
  clearCart,
  getCart,
  removeProductFromCart,
  updateCartItemQuantity
} from "../services/cart.service.js";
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

export const addProductToCartController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await addProductToCart(readAuthUserId(req), req.body);

    sendSuccess(res, 201, "Product added to cart successfully", { cart });
  } catch (error) {
    next(error);
  }
};

export const getCartController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await getCart(readAuthUserId(req));

    sendSuccess(res, 200, "Cart fetched successfully", { cart });
  } catch (error) {
    next(error);
  }
};

export const updateCartItemQuantityController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await updateCartItemQuantity(readAuthUserId(req), readProductIdParam(req), req.body);

    sendSuccess(res, 200, "Cart item updated successfully", { cart });
  } catch (error) {
    next(error);
  }
};

export const removeProductFromCartController: RequestHandler = async (req, res, next) => {
  try {
    const optionSignature = typeof req.query.optionSignature === "string" ? req.query.optionSignature : undefined;
    const cart = await removeProductFromCart(readAuthUserId(req), readProductIdParam(req), optionSignature);

    sendSuccess(res, 200, "Product removed from cart successfully", { cart });
  } catch (error) {
    next(error);
  }
};

export const clearCartController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await clearCart(readAuthUserId(req));

    sendSuccess(res, 200, "Cart cleared successfully", { cart });
  } catch (error) {
    next(error);
  }
};
