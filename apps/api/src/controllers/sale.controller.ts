import type { Request, RequestHandler } from "express";
import { createSale, deleteSale, getRealOffers, listSales, previewSale, updateSale } from "../services/sale.service.js";
import { sendSuccess } from "../utils/api-response.js";

// The address was checked before it comes here.
const readId = (req: Request) => req.params.id ?? "";

export const listSalesController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Sales fetched successfully", { sales: await listSales() });
  } catch (error) {
    next(error);
  }
};

export const getRealOffersController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Offers fetched successfully", { offers: await getRealOffers() });
  } catch (error) {
    next(error);
  }
};

export const previewSaleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Sale previewed successfully", await previewSale(req.body));
  } catch (error) {
    next(error);
  }
};

export const createSaleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Sale created successfully", { sale: await createSale(req.body) });
  } catch (error) {
    next(error);
  }
};

export const updateSaleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Sale updated successfully", { sale: await updateSale(readId(req), req.body) });
  } catch (error) {
    next(error);
  }
};

export const deleteSaleController: RequestHandler = async (req, res, next) => {
  try {
    await deleteSale(readId(req));
    sendSuccess(res, 200, "Sale deleted successfully", null);
  } catch (error) {
    next(error);
  }
};
