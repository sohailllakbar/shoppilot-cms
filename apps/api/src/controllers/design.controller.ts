import type { RequestHandler } from "express";
import { chooseDesign, goBack, listDesigns, readTry, tryDesign } from "../services/design.service.js";
import { sendSuccess } from "../utils/api-response.js";

export const listDesignsController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Designs fetched successfully", await listDesigns());
  } catch (error) {
    next(error);
  }
};

export const chooseDesignController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Your store wears the new design", await chooseDesign(req.body, req.authUser!.userId));
  } catch (error) {
    next(error);
  }
};

export const goBackController: RequestHandler = async (_req, res, next) => {
  try {
    await goBack();
    sendSuccess(res, 200, "Your store looks as it did before", {});
  } catch (error) {
    next(error);
  }
};

export const tryDesignController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Have a look", tryDesign(req.body));
  } catch (error) {
    next(error);
  }
};

export const readTryController: RequestHandler = async (req, res, next) => {
  try {
    res.set("Cache-Control", "private, no-store");
    sendSuccess(res, 200, "Design fetched successfully", await readTry(String(req.params.token)));
  } catch (error) {
    next(error);
  }
};
