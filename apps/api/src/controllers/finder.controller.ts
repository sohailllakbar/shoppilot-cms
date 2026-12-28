import type { RequestHandler } from "express";
import { findProducts, getFinder, getFinderForTeam, saveFinder } from "../services/finder.service.js";
import { sendSuccess } from "../utils/api-response.js";

export const getFinderController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Questions fetched successfully", { finder: await getFinder() });
  } catch (error) {
    next(error);
  }
};

export const findProductsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Products found successfully", await findProducts(typeof req.query.answers === "string" ? req.query.answers : ""));
  } catch (error) {
    next(error);
  }
};

export const getFinderForTeamController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Questions fetched successfully", { finder: await getFinderForTeam() });
  } catch (error) {
    next(error);
  }
};

export const saveFinderController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Questions saved successfully", { finder: await saveFinder(req.body) });
  } catch (error) {
    next(error);
  }
};
