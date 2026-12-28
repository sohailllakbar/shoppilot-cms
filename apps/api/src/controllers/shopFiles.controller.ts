import type { RequestHandler } from "express";
import { listCustomersForFile, listOrdersForFile } from "../services/shopFiles.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { CustomersFileQuery, OrdersFileQuery } from "../validations/shopFiles.validation.js";

export const ordersFileController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Orders fetched successfully", await listOrdersForFile(req.query as unknown as OrdersFileQuery));
  } catch (error) {
    next(error);
  }
};

export const customersFileController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customers fetched successfully", await listCustomersForFile(req.query as unknown as CustomersFileQuery));
  } catch (error) {
    next(error);
  }
};
