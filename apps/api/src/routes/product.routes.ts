import { Router } from "express";
import {
  changeSeveralProductsController,
  createProductController,
  deleteProductController,
  deleteSeveralProductsController,
  getProductBySlugController,
  getProductController,
  getProductFiltersController,
  listProductsController,
  removeSampleProductsController,
  updateProductController
} from "../controllers/product.controller.js";
import { generateProductCopyController } from "../controllers/productAi.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  changeSeveralProductsSchema,
  createProductSchema,
  deleteSeveralProductsSchema,
  getProductByIdSchema,
  getProductBySlugSchema,
  productFiltersSchema,
  listProductsSchema,
  updateProductSchema
} from "../validators/product.validation.js";
import { generateProductCopySchema } from "../validators/productAi.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

export const productRouter = Router();

// optionalAuthenticate: this list/detail pair is shared by anonymous
// storefront traffic (tenant-scoped by x-store-slug) and the admin app's own
// product pages (which only ever send a bearer token, never x-store-slug) —
// see auth.middleware.ts for why both need to resolve the right store here.
// No staff-tier check: an anonymous storefront request has no staffTier to
// check in the first place, and an authenticated admin viewing the catalog
// is exactly the "products.view" grant every tier already has.
productRouter.get("/", optionalAuthenticate, validate(listProductsSchema), liveContentOnly({ isActive: true }), listProductsController);
// Public: only products that are on sale.
productRouter.get("/filters", optionalAuthenticate, validate(productFiltersSchema), getProductFiltersController);
// The admin shows this answer in its Product Detail preview, so it has to be the signed-in owner's store.
productRouter.get("/slug/:slug", optionalAuthenticate, validate(getProductBySlugSchema), getProductBySlugController);
productRouter.get("/:id", optionalAuthenticate, staffOnly, validate(getProductByIdSchema), getProductController);
productRouter.post(
  "/",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(createProductSchema),
  createProductController
);
// Draft-only: generates copy for the admin to review, never writes to a product
// directly, so it only needs the same "can manage products" gate as creation.
productRouter.post(
  "/ai/copy",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(generateProductCopySchema),
  generateProductCopyController
);
// Before "/:id", which would read "several" as an id.
productRouter.patch("/several", authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("products", "manage"), validate(changeSeveralProductsSchema), changeSeveralProductsController);
productRouter.delete("/several", authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("products", "manage"), validate(deleteSeveralProductsSchema), deleteSeveralProductsController);
productRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(updateProductSchema),
  updateProductController
);
// Before "/:id", which would read "samples" as an id.
productRouter.delete("/samples", authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("products", "manage"), removeSampleProductsController);
productRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(getProductByIdSchema),
  deleteProductController
);
