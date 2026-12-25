import type { RequestHandler } from "express";
import { createStockRequest, deleteStockRequest, listStockRequests, updateStockRequest } from "../services/stockRequest.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { StockRequestStatus } from "../validations/stockRequest.validation.js";

export const createStockRequestController: RequestHandler = async (req, res, next) => {
  try {
    await createStockRequest(req.body);
    sendSuccess(res, 201, "We will tell you when it is back");
  } catch (error) {
    next(error);
  }
};

export const listStockRequestsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Waiting customers fetched successfully", await listStockRequests(req.query.status as StockRequestStatus));
  } catch (error) {
    next(error);
  }
};

export const updateStockRequestController: RequestHandler<{ id: string }> = async (req, res, next) => {
  try {
    await updateStockRequest(req.params.id, req.body.status);
    sendSuccess(res, 200, "Request updated successfully");
  } catch (error) {
    next(error);
  }
};

export const deleteStockRequestController: RequestHandler<{ id: string }> = async (req, res, next) => {
  try {
    await deleteStockRequest(req.params.id);
    sendSuccess(res, 200, "Request removed successfully");
  } catch (error) {
    next(error);
  }
};
