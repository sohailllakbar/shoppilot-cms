import type { RequestHandler } from "express";
import { listCouriers } from "../services/courier.service.js";
import { sendSuccess } from "../utils/api-response.js";

export const listCouriersController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Couriers fetched successfully", { couriers: await listCouriers() });
  } catch (error) {
    next(error);
  }
};
