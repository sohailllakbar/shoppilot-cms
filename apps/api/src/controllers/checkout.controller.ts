import type { RequestHandler } from "express";
import { firstPayPage } from "../services/cardDoor.service.js";
import { calculateCheckoutSummary, completeCheckout } from "../services/checkout.service.js";
import { sayWhatWasBought } from "../middleware/public-cache.middleware.js";
import { readShopper } from "../middleware/shopper.middleware.js";
import { sendSuccess } from "../utils/api-response.js";

export const checkoutSummaryController: RequestHandler = async (req, res, next) => {
  try {
    const shopper = readShopper(req);
    const summary = await calculateCheckoutSummary(shopper.id, req.body, { isGuest: shopper.isGuest });

    sendSuccess(res, 200, "Checkout summary calculated successfully", summary);
  } catch (error) {
    next(error);
  }
};

export const checkoutController: RequestHandler = async (req, res, next) => {
  try {
    const shopper = readShopper(req);
    const order = await completeCheckout(shopper.id, req.body, { isGuest: shopper.isGuest });

    sayWhatWasBought(res, (order?.items ?? []).map((item) => item.product));
    // Paying by card happens on the page of the card company. Empty when that could not be opened yet.
    sendSuccess(res, 201, "Checkout completed successfully", { order, ...(order?.waitsForCard ? { payAt: await firstPayPage(order._id) } : {}) });
  } catch (error) {
    next(error);
  }
};
