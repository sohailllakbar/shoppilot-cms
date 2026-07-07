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

export const announcementBarRoutes = Router();

announcementBarRoutes.get("/", getPublicAnnouncementBarController);
announcementBarRoutes.get("/settings", ...adminOnly, getAnnouncementBarSettingsController);
announcementBarRoutes.patch("/settings", ...adminOnly, validate(updateAnnouncementBarSettingsSchema), updateAnnouncementBarSettingsController);
announcementBarRoutes.post("/settings/reset", ...adminOnly, resetAnnouncementBarSettingsController);
announcementBarRoutes.post("/items", ...adminOnly, validate(createAnnouncementItemSchema), createAnnouncementItemController);
announcementBarRoutes.get("/items", ...adminOnly, validate(listAnnouncementItemsSchema), listAnnouncementItemsController);
announcementBarRoutes.patch("/items/reorder", ...adminOnly, validate(reorderAnnouncementItemsSchema), reorderAnnouncementItemsController);
announcementBarRoutes.get("/items/:id", ...adminOnly, validate(announcementItemIdSchema), getAnnouncementItemController);
announcementBarRoutes.patch("/items/:id/status", ...adminOnly, validate(updateAnnouncementItemStatusSchema), updateAnnouncementItemStatusController);
announcementBarRoutes.patch("/items/:id", ...adminOnly, validate(updateAnnouncementItemSchema), updateAnnouncementItemController);
announcementBarRoutes.delete("/items/:id", ...adminOnly, validate(announcementItemIdSchema), deleteAnnouncementItemController);
