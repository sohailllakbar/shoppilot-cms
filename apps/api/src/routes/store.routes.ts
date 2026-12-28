import { Router } from "express";
import {
  createStoreAdminController,
  createStoreController,
  deleteStoreController,
  getPlatformOverviewController,
  getStoreBySlugController,
  getStoreOverviewController,
  impersonateStoreController,
  listAuditLogsController,
  listShopKitsController,
  listStoresController,
  makeShopCopyController,
  openShopController,
  openShopCopyController,
  removeSecondStepController,
  resetStoreAdminPasswordController,
  updateStoreController
} from "../controllers/store.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createStoreAdminSchema,
  createStoreSchema,
  deleteStoreSchema,
  getStoreBySlugSchema,
  impersonateStoreSchema,
  listAuditLogsSchema,
  listStoresSchema,
  openCopySchema,
  openShopSchema,
  resetStoreAdminPasswordSchema,
  storeIdSchema,
  updateStoreSchema
} from "../validators/store.validation.js";

export const storeRoutes = Router();

storeRoutes.use(authenticate, authorizeRoles("platform_admin"));

storeRoutes.post("/", validate(createStoreSchema), createStoreController);
storeRoutes.get("/", validate(listStoresSchema), listStoresController);
// A finished shop with sample products and the sign-in of its owner.
storeRoutes.post("/open", validate(openShopSchema), openShopController);
storeRoutes.get("/kits", listShopKitsController);
// The body is the packed file itself, so it goes past the limit for forms and is never whole in the memory.
storeRoutes.post("/copies", validate(openCopySchema), openShopCopyController);
storeRoutes.get("/:id/copy", validate(storeIdSchema), makeShopCopyController);
// Namespaced under /slug/ so this never collides with the single-segment /:id routes below.
storeRoutes.get("/slug/:slug", validate(getStoreBySlugSchema), getStoreBySlugController);
// Must stay registered before /:id below, for the same reason.
storeRoutes.get("/overview", getPlatformOverviewController);
storeRoutes.get("/audit-log", validate(listAuditLogsSchema), listAuditLogsController);
storeRoutes.post("/:id/admins", validate(createStoreAdminSchema), createStoreAdminController);
storeRoutes.patch(
  "/:id/admins/:adminId/reset-password",
  validate(resetStoreAdminPasswordSchema),
  resetStoreAdminPasswordController
);
storeRoutes.delete("/:id/admins/:adminId/second-step", validate(resetStoreAdminPasswordSchema), removeSecondStepController);
storeRoutes.post("/:id/impersonate", validate(impersonateStoreSchema), impersonateStoreController);
storeRoutes.get("/:id", validate(storeIdSchema), getStoreOverviewController);
storeRoutes.patch("/:id", validate(updateStoreSchema), updateStoreController);
storeRoutes.delete("/:id", validate(deleteStoreSchema), deleteStoreController);
