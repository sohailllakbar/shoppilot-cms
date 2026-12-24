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
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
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
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const navigationRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own navigation manager (bearer token only) — see
// auth.middleware.ts.
navigationRoutes.get("/", optionalAuthenticate, validate(listNavigationItemsSchema), liveContentOnly({ isActive: true }), listNavigationItemsController);
navigationRoutes.get("/active", validate(listActiveNavigationSchema), listActiveNavigationItemsController);
navigationRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(navigationItemIdSchema), getNavigationItemByIdController);
navigationRoutes.post("/", ...canManage, validate(createNavigationItemSchema), createNavigationItemController);
navigationRoutes.patch("/:id/status", ...canManage, validate(updateNavigationItemStatusSchema), updateNavigationItemStatusController);
navigationRoutes.patch("/:id", ...canManage, validate(updateNavigationItemSchema), updateNavigationItemController);
navigationRoutes.delete("/:id", ...canManage, validate(navigationItemIdSchema), deleteNavigationItemController);
