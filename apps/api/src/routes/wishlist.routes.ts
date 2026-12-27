import { Router } from "express";
import {
  addProductToWishlistController,
  clearWishlistController,
  getWishlistController,
  mergeWishlistController,
  removeProductFromWishlistController
} from "../controllers/wishlist.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  addWishlistItemSchema,
  mergeWishlistSchema,
  removeWishlistItemSchema
} from "../validations/wishlist.validation.js";

export const wishlistRoutes = Router();

wishlistRoutes.use(authenticate);

wishlistRoutes.post("/", validate(addWishlistItemSchema), addProductToWishlistController);
wishlistRoutes.post("/merge", validate(mergeWishlistSchema), mergeWishlistController);
wishlistRoutes.get("/", getWishlistController);
wishlistRoutes.delete("/", clearWishlistController);
wishlistRoutes.delete("/:productId", validate(removeWishlistItemSchema), removeProductFromWishlistController);
