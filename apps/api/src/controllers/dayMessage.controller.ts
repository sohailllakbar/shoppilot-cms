import type { RequestHandler } from "express";
import { customerSaidNo, listDayMessages, markDayMessage } from "../services/dayMessage.service.js";
import { openRating, rateProduct, sayNoToMessages } from "../services/rateOrder.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListDayMessagesQuery } from "../validations/dayMessage.validation.js";

export const listDayMessagesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Messages fetched successfully", await listDayMessages(req.query as unknown as ListDayMessagesQuery));
  } catch (error) {
    next(error);
  }
};

export const markDayMessageController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.authUser) throw new ApiError(401, "Authentication is required");
    await markDayMessage(String(req.params.id), req.body, req.authUser.userId);
    sendSuccess(res, 200, "Message updated successfully", null);
  } catch (error) {
    next(error);
  }
};

export const customerSaidNoController: RequestHandler = async (req, res, next) => {
  try {
    await customerSaidNo(String(req.params.id));
    sendSuccess(res, 200, "They get no more messages like these", null);
  } catch (error) {
    next(error);
  }
};

export const openRatingController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Order opened successfully", await openRating(String(req.params.code)));
  } catch (error) {
    next(error);
  }
};

export const rateProductController: RequestHandler = async (req, res, next) => {
  try {
    await rateProduct(String(req.params.code), req.body);
    sendSuccess(res, 201, "Thank you for your review", null);
  } catch (error) {
    next(error);
  }
};

export const sayNoToMessagesController: RequestHandler = async (req, res, next) => {
  try {
    await sayNoToMessages(String(req.params.code));
    sendSuccess(res, 200, "You get no more messages like these", null);
  } catch (error) {
    next(error);
  }
};
