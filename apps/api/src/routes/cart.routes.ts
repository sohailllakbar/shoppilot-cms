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
import { openBagController, rememberShopperController } from "../controllers/leftBag.controller.js";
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
import { bagContactSchema, openBagSchema } from "../validations/leftBag.validation.js";

export const cartRoutes = Router();

// Anyone can start a bag, so one visitor must not be able to fill the database with them.
const notTooOften = rateLimit({ limit: 120, windowMs: 10 * 60 * 1000 });
cartRoutes.post("/", notTooOften, identifyOrStartShopper, validate(addCartItemSchema), addProductToCartController);
cartRoutes.post("/together", notTooOften, identifyOrStartShopper, validate(addCartItemsSchema), addSeveralToCartController);

// A code has 96 random bits, so nobody finds one by trying.
cartRoutes.post("/open", rateLimit({ limit: 30, windowMs: 10 * 60 * 1000 }), validate(openBagSchema), openBagController);

cartRoutes.use(identifyShopper);

cartRoutes.post("/contact", validate(bagContactSchema), rememberShopperController);
cartRoutes.post("/merge", validate(mergeCartSchema), mergeGuestCartController);
cartRoutes.get("/", getCartController);
cartRoutes.delete("/", clearCartController);
cartRoutes.patch("/:productId", validate(updateCartItemSchema), updateCartItemQuantityController);
cartRoutes.delete("/:productId", validate(removeCartItemSchema), removeProductFromCartController);
