import type { Request, RequestHandler } from "express";
import {
  addProductToCart,
  addToCart,
  clearCart,
  getCart,
  mergeGuestCart,
  removeProductFromCart,
  updateCartItemQuantity
} from "../services/cart.service.js";
import { withOffers } from "../services/offer.service.js";
import { readShopper } from "../middleware/shopper.middleware.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import { readGuestToken } from "../utils/jwt.js";

const readProductIdParam = (req: Request) => {
  const productId = req.params.productId;

  if (!productId) {
    throw new ApiError(400, "Invalid product ID");
  }

  return productId;
};

export const addProductToCartController: RequestHandler = async (req, res, next) => {
  try {
    const { id, isGuest, newGuestToken } = readShopper(req);
    const cart = await addProductToCart(id, req.body, { isGuest });

    sendSuccess(res, 201, "Product added to cart successfully", { cart: await withOffers(cart), ...(newGuestToken ? { guestToken: newGuestToken } : {}) });
  } catch (error) {
    next(error);
  }
};

export const addSeveralToCartController: RequestHandler = async (req, res, next) => {
  try {
    const { id, isGuest, newGuestToken } = readShopper(req);
    const cart = await addToCart(id, req.body.items, { isGuest });

    sendSuccess(res, 201, "Products added to cart successfully", { cart: await withOffers(cart), ...(newGuestToken ? { guestToken: newGuestToken } : {}) });
  } catch (error) {
    next(error);
  }
};

export const getCartController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await getCart(readShopper(req).id);

    sendSuccess(res, 200, "Cart fetched successfully", { cart: await withOffers(cart) });
  } catch (error) {
    next(error);
  }
};

export const updateCartItemQuantityController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await updateCartItemQuantity(readShopper(req).id, readProductIdParam(req), req.body);

    sendSuccess(res, 200, "Cart item updated successfully", { cart: await withOffers(cart) });
  } catch (error) {
    next(error);
  }
};

export const removeProductFromCartController: RequestHandler = async (req, res, next) => {
  try {
    const optionSignature = typeof req.query.optionSignature === "string" ? req.query.optionSignature : undefined;
    const cart = await removeProductFromCart(readShopper(req).id, readProductIdParam(req), optionSignature);

    sendSuccess(res, 200, "Product removed from cart successfully", { cart: await withOffers(cart) });
  } catch (error) {
    next(error);
  }
};

export const clearCartController: RequestHandler = async (req, res, next) => {
  try {
    const cart = await clearCart(readShopper(req).id);

    sendSuccess(res, 200, "Cart cleared successfully", { cart: await withOffers(cart) });
  } catch (error) {
    next(error);
  }
};

export const mergeGuestCartController: RequestHandler = async (req, res, next) => {
  try {
    const { id, isGuest } = readShopper(req);
    const guest = readGuestToken(req.body.guestToken);
    if (isGuest) throw new ApiError(401, "Authentication required");
    if (!guest || guest.storeId !== req.authUser?.storeId) throw new ApiError(400, "This bag is no longer available");
    const cart = await mergeGuestCart(id, guest.guestId);

    sendSuccess(res, 200, "Bag moved to your account", { cart: await withOffers(cart) });
  } catch (error) {
    next(error);
  }
};
