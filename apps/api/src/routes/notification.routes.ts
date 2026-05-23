import { Router } from "express";
import {
  clearReadNotificationsController,
  createNotificationController,
  deleteNotificationController,
  getNotificationByIdController,
  listMyNotificationsController,
  listNotificationsController,
  listUnreadNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
  markNotificationUnreadController,
  updateNotificationController
} from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  clearReadNotificationsSchema,
  createNotificationSchema,
  getNotificationByIdSchema,
  listMyNotificationsSchema,
  listNotificationsSchema,
  listUnreadNotificationsSchema,
  markAllNotificationsReadSchema,
  updateNotificationSchema
} from "../validations/notification.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const notificationRoutes = Router();

notificationRoutes.post("/", ...adminOnly, validate(createNotificationSchema), createNotificationController);
notificationRoutes.get("/", ...adminOnly, validate(listNotificationsSchema), listNotificationsController);
notificationRoutes.get("/my", ...adminOnly, validate(listMyNotificationsSchema), listMyNotificationsController);
notificationRoutes.get("/unread", ...adminOnly, validate(listUnreadNotificationsSchema), listUnreadNotificationsController);
notificationRoutes.patch("/mark-all-read", ...adminOnly, validate(markAllNotificationsReadSchema), markAllNotificationsReadController);
notificationRoutes.delete("/read/clear", ...adminOnly, validate(clearReadNotificationsSchema), clearReadNotificationsController);
notificationRoutes.patch("/:id/read", ...adminOnly, validate(getNotificationByIdSchema), markNotificationReadController);
notificationRoutes.patch("/:id/unread", ...adminOnly, validate(getNotificationByIdSchema), markNotificationUnreadController);
notificationRoutes.get("/:id", ...adminOnly, validate(getNotificationByIdSchema), getNotificationByIdController);
notificationRoutes.patch("/:id", ...adminOnly, validate(updateNotificationSchema), updateNotificationController);
notificationRoutes.delete("/:id", ...adminOnly, validate(getNotificationByIdSchema), deleteNotificationController);
