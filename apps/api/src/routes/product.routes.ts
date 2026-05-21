import { Router } from "express";
import {
  createProductController,
  deleteProductController,
  getProductController,
  listProductsController,
  updateProductController
} from "../controllers/product.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createProductSchema,
  getProductByIdSchema,
  listProductsSchema,
  updateProductSchema
} from "../validators/product.validation.js";

export const productRouter = Router();

productRouter.get("/", validate(listProductsSchema), listProductsController);
productRouter.get("/:id", validate(getProductByIdSchema), getProductController);
productRouter.post(
  "/",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(createProductSchema),
  createProductController
);
productRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(updateProductSchema),
  updateProductController
);
productRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(getProductByIdSchema),
  deleteProductController
);
