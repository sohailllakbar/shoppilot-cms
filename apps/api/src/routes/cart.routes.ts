import { Router } from "express";
import {
  addProductToCartController,
  clearCartController,
  getCartController,
  removeProductFromCartController,
  updateCartItemQuantityController
} from "../controllers/cart.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  addCartItemSchema,
  removeCartItemSchema,
  updateCartItemSchema
} from "../validations/cart.validation.js";

export const cartRoutes = Router();

cartRoutes.use(authenticate);

cartRoutes.post("/", validate(addCartItemSchema), addProductToCartController);
cartRoutes.get("/", getCartController);
cartRoutes.delete("/", clearCartController);
cartRoutes.patch("/:productId", validate(updateCartItemSchema), updateCartItemQuantityController);
cartRoutes.delete("/:productId", validate(removeCartItemSchema), removeProductFromCartController);
