import { Router } from "express";
import {
  createAnnouncementItemController,
  deleteAnnouncementItemController,
  getAnnouncementBarSettingsController,
  getAnnouncementItemController,
  getPublicAnnouncementBarController,
  listAnnouncementItemsController,
  reorderAnnouncementItemsController,
  resetAnnouncementBarSettingsController,
  updateAnnouncementBarSettingsController,
  updateAnnouncementItemController,
  updateAnnouncementItemStatusController
} from "../controllers/announcementBar.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  announcementItemIdSchema,
  createAnnouncementItemSchema,
  listAnnouncementItemsSchema,
  reorderAnnouncementItemsSchema,
  updateAnnouncementBarSettingsSchema,
  updateAnnouncementItemSchema,
  updateAnnouncementItemStatusSchema
} from "../validations/announcementBar.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("websiteBuilder", "view")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const announcementBarRoutes = Router();

announcementBarRoutes.get("/", getPublicAnnouncementBarController);
announcementBarRoutes.get("/settings", ...canView, getAnnouncementBarSettingsController);
announcementBarRoutes.patch("/settings", ...canManage, validate(updateAnnouncementBarSettingsSchema), updateAnnouncementBarSettingsController);
announcementBarRoutes.post("/settings/reset", ...canManage, resetAnnouncementBarSettingsController);
announcementBarRoutes.post("/items", ...canManage, validate(createAnnouncementItemSchema), createAnnouncementItemController);
announcementBarRoutes.get("/items", ...canView, validate(listAnnouncementItemsSchema), listAnnouncementItemsController);
announcementBarRoutes.patch("/items/reorder", ...canManage, validate(reorderAnnouncementItemsSchema), reorderAnnouncementItemsController);
announcementBarRoutes.get("/items/:id", ...canView, validate(announcementItemIdSchema), getAnnouncementItemController);
announcementBarRoutes.patch("/items/:id/status", ...canManage, validate(updateAnnouncementItemStatusSchema), updateAnnouncementItemStatusController);
announcementBarRoutes.patch("/items/:id", ...canManage, validate(updateAnnouncementItemSchema), updateAnnouncementItemController);
announcementBarRoutes.delete("/items/:id", ...canManage, validate(announcementItemIdSchema), deleteAnnouncementItemController);
