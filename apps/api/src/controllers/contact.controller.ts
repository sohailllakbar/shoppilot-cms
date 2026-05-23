import type { Request, RequestHandler } from "express";
import {
  assignContactMessage,
  createContactMessage,
  deleteContactMessage,
  getContactMessageById,
  listContactMessages,
  markContactMessageAsRead,
  updateContactMessage,
  updateContactMessagePriority,
  updateContactMessageStatus
} from "../services/contact.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListContactMessagesQuery } from "../validations/contact.validation.js";

const readOptionalAuthUserId = (req: Request) => req.authUser?.userId;

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid contact message ID");
  }

  return id;
};

const readRequestMetadata = (req: Request) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const ipAddress = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(",")[0]?.trim();

  return {
    ipAddress: ipAddress || req.ip,
    userAgent: req.get("user-agent") ?? "",
    userId: readOptionalAuthUserId(req)
  };
};

export const createContactMessageController: RequestHandler = async (req, res, next) => {
  try {
    const message = await createContactMessage(req.body, readRequestMetadata(req));

    sendSuccess(res, 201, "Message submitted successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const listContactMessagesController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listContactMessages(req.query as unknown as ListContactMessagesQuery);

    sendSuccess(res, 200, "Contact messages fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getContactMessageByIdController: RequestHandler = async (req, res, next) => {
  try {
    const message = await getContactMessageById(readIdParam(req));

    sendSuccess(res, 200, "Contact message fetched successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const updateContactMessageController: RequestHandler = async (req, res, next) => {
  try {
    const message = await updateContactMessage(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Contact message updated successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const updateContactMessageStatusController: RequestHandler = async (req, res, next) => {
  try {
    const message = await updateContactMessageStatus(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Contact message status updated successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const updateContactMessagePriorityController: RequestHandler = async (req, res, next) => {
  try {
    const message = await updateContactMessagePriority(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Contact message priority updated successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const assignContactMessageController: RequestHandler = async (req, res, next) => {
  try {
    const message = await assignContactMessage(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Contact message assigned successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const markContactMessageAsReadController: RequestHandler = async (req, res, next) => {
  try {
    const message = await markContactMessageAsRead(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Contact message marked as read successfully", { message });
  } catch (error) {
    next(error);
  }
};

export const deleteContactMessageController: RequestHandler = async (req, res, next) => {
  try {
    await deleteContactMessage(readIdParam(req));

    sendSuccess(res, 200, "Contact message deleted successfully");
  } catch (error) {
    next(error);
  }
};
