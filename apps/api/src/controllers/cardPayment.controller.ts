import type { Request, RequestHandler } from "express";
import { endAllPages, lookAtPayment, payOrder, takeMessage } from "../services/cardDoor.service.js";
import { listPaymentCompanies, removeKeys, saveKeys, switchCompany } from "../services/paymentAccount.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const actorOf = ({ authUser }: Request) => {
  if (!authUser) throw new ApiError(401, "Authentication required");
  return { userId: authUser.userId, email: authUser.email, storeId: authUser.storeId };
};

export const listPaymentCompaniesController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment companies fetched successfully", { companies: await listPaymentCompanies() });
  } catch (error) {
    next(error);
  }
};

export const saveKeysController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Your keys are saved", { companies: await saveKeys(req.params.company!, req.body.keys, actorOf(req), endAllPages) });
  } catch (error) {
    next(error);
  }
};

export const switchCompanyController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Saved", { companies: await switchCompany(req.params.company!, req.body.isOn, actorOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const removeKeysController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Your keys are removed", { companies: await removeKeys(req.params.company!, actorOf(req), endAllPages) });
  } catch (error) {
    next(error);
  }
};

export const payOrderController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "You can pay there", await payOrder(req.body));
  } catch (error) {
    next(error);
  }
};

export const lookAtPaymentController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "We asked the card company", await lookAtPayment(req.body));
  } catch (error) {
    next(error);
  }
};

export const takeMessageController: RequestHandler = async (req, res, next) => {
  try {
    await takeMessage(req.params.company!, req.params.storeId!, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), req.headers);
    sendSuccess(res, 200, "Thank you");
  } catch (error) {
    next(error);
  }
};
