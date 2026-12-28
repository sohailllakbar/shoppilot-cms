import type { Request, RequestHandler } from "express";
import { readShopper } from "../middleware/shopper.middleware.js";
import { forgetBagContact, listLeftBags, markBagWritten, openBagByCode, rememberShopper } from "../services/leftBag.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListLeftBagsQuery } from "../validations/leftBag.validation.js";

// The address was checked before it comes here.
const readId = (req: Request) => req.params.id ?? "";

export const rememberShopperController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Contact received", await rememberShopper(readShopper(req).id, req.body));
  } catch (error) {
    next(error);
  }
};

export const openBagController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Bag opened successfully", await openBagByCode(req.body.code));
  } catch (error) {
    next(error);
  }
};

export const listLeftBagsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Bags fetched successfully", await listLeftBags(req.query as unknown as ListLeftBagsQuery));
  } catch (error) {
    next(error);
  }
};

export const markBagWrittenController: RequestHandler = async (req, res, next) => {
  try {
    await markBagWritten(readId(req), req.body.written);
    sendSuccess(res, 200, "Bag updated successfully", null);
  } catch (error) {
    next(error);
  }
};

export const forgetBagContactController: RequestHandler = async (req, res, next) => {
  try {
    await forgetBagContact(readId(req));
    sendSuccess(res, 200, "The number is forgotten", null);
  } catch (error) {
    next(error);
  }
};
