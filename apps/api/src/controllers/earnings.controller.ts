import type { Request, RequestHandler } from "express";
import { listCosts, saveCosts, saveParcelCosts } from "../services/costs.service.js";
import { createExpense, deleteExpense, getMonthEarnings, getOrderEarnings, saveOrderParcel, updateExpense } from "../services/earnings.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListCostsQuery } from "../validations/earnings.validation.js";

const userIdOf = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const getMonthEarningsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Earnings fetched successfully", await getMonthEarnings(req.query.month as string | undefined));
  } catch (error) {
    next(error);
  }
};

export const listCostsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Costs fetched successfully", await listCosts(req.query as unknown as ListCostsQuery));
  } catch (error) {
    next(error);
  }
};

export const saveCostsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Costs saved successfully", await saveCosts(req.body, userIdOf(req)));
  } catch (error) {
    next(error);
  }
};

export const saveParcelCostsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Parcel costs saved successfully", await saveParcelCosts(req.body));
  } catch (error) {
    next(error);
  }
};

export const getOrderEarningsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Order earnings fetched successfully", await getOrderEarnings(req.params.id ?? ""));
  } catch (error) {
    next(error);
  }
};

export const saveOrderParcelController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Parcel cost saved successfully", await saveOrderParcel(req.params.id ?? "", req.body.parcel));
  } catch (error) {
    next(error);
  }
};

export const createExpenseController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Cost added successfully", { expense: await createExpense(req.body, userIdOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const updateExpenseController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Cost updated successfully", { expense: await updateExpense(req.params.id ?? "", req.body, userIdOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const deleteExpenseController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Cost removed successfully", await deleteExpense(req.params.id ?? "", req.query.month as string | undefined));
  } catch (error) {
    next(error);
  }
};
