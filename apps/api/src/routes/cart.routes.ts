import { Router } from "express";
import {
  addProductToCartController,
  addSeveralToCartController,
  clearCartController,
  getCartController,
  mergeGuestCartController,
  removeProductFromCartController,
  updateCartItemQuantityController
} from "../controllers/cart.controller.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { identifyOrStartShopper, identifyShopper } from "../middleware/shopper.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  addCartItemSchema,
  addCartItemsSchema,
  mergeCartSchema,
  removeCartItemSchema,
  updateCartItemSchema
} from "../validations/cart.validation.js";

export const cartRoutes = Router();

// Anyone can start a bag, so one visitor must not be able to fill the database with them.
const notTooOften = rateLimit({ limit: 120, windowMs: 10 * 60 * 1000 });
cartRoutes.post("/", notTooOften, identifyOrStartShopper, validate(addCartItemSchema), addProductToCartController);
cartRoutes.post("/together", notTooOften, identifyOrStartShopper, validate(addCartItemsSchema), addSeveralToCartController);

cartRoutes.use(identifyShopper);

cartRoutes.post("/merge", validate(mergeCartSchema), mergeGuestCartController);
cartRoutes.get("/", getCartController);
cartRoutes.delete("/", clearCartController);
cartRoutes.patch("/:productId", validate(updateCartItemSchema), updateCartItemQuantityController);
cartRoutes.delete("/:productId", validate(removeCartItemSchema), removeProductFromCartController);
