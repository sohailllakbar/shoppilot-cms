import { Router } from "express";
import {
  createNavigationItemController,
  deleteNavigationItemController,
  getNavigationItemByIdController,
  listActiveNavigationItemsController,
  listNavigationItemsController,
  updateNavigationItemController,
  updateNavigationItemStatusController
} from "../controllers/navigation.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createNavigationItemSchema,
  listActiveNavigationSchema,
  listNavigationItemsSchema,
  navigationItemIdSchema,
  updateNavigationItemSchema,
  updateNavigationItemStatusSchema
} from "../validations/navigation.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const navigationRoutes = Router();

navigationRoutes.get("/", validate(listNavigationItemsSchema), listNavigationItemsController);
navigationRoutes.get("/active", validate(listActiveNavigationSchema), listActiveNavigationItemsController);
navigationRoutes.get("/:id", validate(navigationItemIdSchema), getNavigationItemByIdController);
navigationRoutes.post("/", ...adminOnly, validate(createNavigationItemSchema), createNavigationItemController);
navigationRoutes.patch("/:id/status", ...adminOnly, validate(updateNavigationItemStatusSchema), updateNavigationItemStatusController);
navigationRoutes.patch("/:id", ...adminOnly, validate(updateNavigationItemSchema), updateNavigationItemController);
navigationRoutes.delete("/:id", ...adminOnly, validate(navigationItemIdSchema), deleteNavigationItemController);
