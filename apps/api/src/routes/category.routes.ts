import { Router } from "express";
import {
  categorySummaryController,
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listCategoriesController,
  updateCategoryController
} from "../controllers/category.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCategorySchema,
  getCategoryByIdSchema,
  listCategoriesSchema,
  updateCategorySchema
} from "../validators/category.validation.js";

export const categoryRouter = Router();

categoryRouter.get("/", validate(listCategoriesSchema), listCategoriesController);
categoryRouter.get("/summary", authenticate, authorizeRoles("super_admin", "store_admin"), categorySummaryController);
categoryRouter.get("/:id", validate(getCategoryByIdSchema), getCategoryController);
categoryRouter.post(
  "/",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(createCategorySchema),
  createCategoryController
);
categoryRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(updateCategorySchema),
  updateCategoryController
);
categoryRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  validate(getCategoryByIdSchema),
  deleteCategoryController
);
