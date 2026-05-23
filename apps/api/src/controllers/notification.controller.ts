import type { Request, RequestHandler } from "express";
import {
  clearReadNotifications,
  createNotification,
  deleteNotification,
  getNotificationById,
  listMyNotifications,
  listNotifications,
  listUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationUnread,
  updateNotification
} from "../services/notification.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  ClearReadNotificationsQuery,
  ListMyNotificationsQuery,
  ListNotificationsQuery,
  ListUnreadNotificationsQuery,
  MarkAllNotificationsReadQuery
} from "../validations/notification.validation.js";

const readAuthContext = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return {
    userId: req.authUser.userId,
    role: req.authUser.role
  };
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid notification ID");
  }

  return id;
};

export const createNotificationController: RequestHandler = async (req, res, next) => {
  try {
    const auth = readAuthContext(req);
    const notification = await createNotification(req.body, auth.userId);

    sendSuccess(res, 201, "Notification created successfully", { notification });
  } catch (error) {
    next(error);
  }
};

export const listNotificationsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listNotifications(req.query as unknown as ListNotificationsQuery);

    sendSuccess(res, 200, "Notifications fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listMyNotificationsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listMyNotifications(readAuthContext(req), req.query as unknown as ListMyNotificationsQuery);

    sendSuccess(res, 200, "My notifications fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listUnreadNotificationsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listUnreadNotifications(readAuthContext(req), req.query as unknown as ListUnreadNotificationsQuery);

    sendSuccess(res, 200, "Unread notifications fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getNotificationByIdController: RequestHandler = async (req, res, next) => {
  try {
    const notification = await getNotificationById(readIdParam(req));

    sendSuccess(res, 200, "Notification fetched successfully", { notification });
  } catch (error) {
    next(error);
  }
};

export const markNotificationReadController: RequestHandler = async (req, res, next) => {
  try {
    const auth = readAuthContext(req);
    const notification = await markNotificationRead(readIdParam(req), auth.userId);

    sendSuccess(res, 200, "Notification marked as read successfully", { notification });
  } catch (error) {
    next(error);
  }
};

export const markNotificationUnreadController: RequestHandler = async (req, res, next) => {
  try {
    const auth = readAuthContext(req);
    const notification = await markNotificationUnread(readIdParam(req), auth.userId);

    sendSuccess(res, 200, "Notification marked as unread successfully", { notification });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsReadController: RequestHandler = async (req, res, next) => {
  try {
    const result = await markAllNotificationsRead(
      readAuthContext(req),
      req.query as unknown as MarkAllNotificationsReadQuery
    );

    sendSuccess(res, 200, "All notifications marked as read successfully", result);
  } catch (error) {
    next(error);
  }
};

export const updateNotificationController: RequestHandler = async (req, res, next) => {
  try {
    const auth = readAuthContext(req);
    const notification = await updateNotification(readIdParam(req), req.body, auth.userId);

    sendSuccess(res, 200, "Notification updated successfully", { notification });
  } catch (error) {
    next(error);
  }
};

export const deleteNotificationController: RequestHandler = async (req, res, next) => {
  try {
    await deleteNotification(readIdParam(req));

    sendSuccess(res, 200, "Notification deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const clearReadNotificationsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await clearReadNotifications(readAuthContext(req), req.query as unknown as ClearReadNotificationsQuery);

    sendSuccess(res, 200, "Read notifications cleared successfully", result);
  } catch (error) {
    next(error);
  }
};
