import type { Request, RequestHandler } from "express";
import {
  deleteSubscriber,
  getSubscriberById,
  listActiveSubscribers,
  listSubscribers,
  subscribeNewsletter,
  unsubscribeNewsletter,
  updateSubscriber,
  updateSubscriberStatus
} from "../services/newsletter.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  ListActiveSubscribersQuery,
  ListSubscribersQuery
} from "../validations/newsletter.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid subscriber ID");
  }

  return id;
};

const readRequestMetadata = (req: Request) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const ipAddress = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(",")[0]?.trim();

  return {
    ipAddress: ipAddress || req.ip,
    userAgent: req.get("user-agent") ?? ""
  };
};

export const subscribeNewsletterController: RequestHandler = async (req, res, next) => {
  try {
    const subscriber = await subscribeNewsletter(req.body, readRequestMetadata(req));

    sendSuccess(res, 201, "Subscribed successfully", { subscriber });
  } catch (error) {
    next(error);
  }
};

/** Somebody of the shop adds a person who said yes on the phone or in the shop. The address of a helper's computer is not theirs. */
export const addSubscriberController: RequestHandler = async (req, res, next) => {
  try {
    const subscriber = await subscribeNewsletter({ ...req.body, source: "admin" }, {});

    sendSuccess(res, 201, "Subscriber added successfully", { subscriber });
  } catch (error) {
    next(error);
  }
};

export const listSubscribersController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listSubscribers(req.query as unknown as ListSubscribersQuery);

    sendSuccess(res, 200, "Subscribers fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listActiveSubscribersController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listActiveSubscribers(req.query as unknown as ListActiveSubscribersQuery);

    sendSuccess(res, 200, "Active subscribers fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getSubscriberByIdController: RequestHandler = async (req, res, next) => {
  try {
    const subscriber = await getSubscriberById(readIdParam(req));

    sendSuccess(res, 200, "Subscriber fetched successfully", { subscriber });
  } catch (error) {
    next(error);
  }
};

export const updateSubscriberController: RequestHandler = async (req, res, next) => {
  try {
    const subscriber = await updateSubscriber(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Subscriber updated successfully", { subscriber });
  } catch (error) {
    next(error);
  }
};

export const updateSubscriberStatusController: RequestHandler = async (req, res, next) => {
  try {
    const subscriber = await updateSubscriberStatus(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Subscriber status updated successfully", { subscriber });
  } catch (error) {
    next(error);
  }
};

export const unsubscribeNewsletterController: RequestHandler = async (req, res, next) => {
  try {
    await unsubscribeNewsletter(req.body);

    sendSuccess(res, 200, "Unsubscribed successfully");
  } catch (error) {
    next(error);
  }
};

export const deleteSubscriberController: RequestHandler = async (req, res, next) => {
  try {
    await deleteSubscriber(readIdParam(req));

    sendSuccess(res, 200, "Subscriber deleted successfully");
  } catch (error) {
    next(error);
  }
};
