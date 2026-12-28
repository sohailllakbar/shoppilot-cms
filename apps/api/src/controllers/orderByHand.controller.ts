import type { RequestHandler } from "express";
import { findPeople, quoteOrderByHand, takeOrderByHand } from "../services/orderByHand.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

export const findPeopleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "People found", { people: await findPeople(String(req.query.search)) });
  } catch (error) {
    next(error);
  }
};

export const quoteByHandController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Order worked out", await quoteOrderByHand(req.body));
  } catch (error) {
    next(error);
  }
};

export const takeByHandController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.authUser) throw new ApiError(401, "Authentication required");
    const { userId, staffTier } = req.authUser;
    sendSuccess(res, 201, "The order is in", { order: await takeOrderByHand(req.body, { userId, staffTier: staffTier ?? null }) });
  } catch (error) {
    next(error);
  }
};
