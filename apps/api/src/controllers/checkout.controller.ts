import type { Request, RequestHandler } from "express";
import { calculateCheckoutSummary, completeCheckout } from "../services/checkout.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

export const checkoutSummaryController: RequestHandler = async (req, res, next) => {
  try {
    const summary = await calculateCheckoutSummary(readAuthUserId(req), req.body);

    sendSuccess(res, 200, "Checkout summary calculated successfully", summary);
  } catch (error) {
    next(error);
  }
};

export const checkoutController: RequestHandler = async (req, res, next) => {
  try {
    const order = await completeCheckout(readAuthUserId(req), req.body);

    sendSuccess(res, 201, "Checkout completed successfully", { order });
  } catch (error) {
    next(error);
  }
};
