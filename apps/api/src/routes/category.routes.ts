import { Router } from "express";
import {
  categorySummaryController,
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listCategoriesController,
  updateCategoryController
} from "../controllers/category.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCategorySchema,
  getCategoryByIdSchema,
  listCategoriesSchema,
  updateCategorySchema
} from "../validators/category.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

export const categoryRouter = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own category pages (bearer token only) — see
// auth.middleware.ts.
categoryRouter.get("/", optionalAuthenticate, validate(listCategoriesSchema), liveContentOnly({ isActive: true }), listCategoriesController);
categoryRouter.get(
  "/summary",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "view"),
  categorySummaryController
);
categoryRouter.get("/:id", optionalAuthenticate, staffOnly, validate(getCategoryByIdSchema), getCategoryController);
categoryRouter.post(
  "/",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(createCategorySchema),
  createCategoryController
);
categoryRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(updateCategorySchema),
  updateCategoryController
);
categoryRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("products", "manage"),
  validate(getCategoryByIdSchema),
  deleteCategoryController
);
