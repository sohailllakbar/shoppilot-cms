import type { Request, RequestHandler } from "express";
import {
  getAuthenticatedCustomerAccount,
  getCustomerActivity,
  getCustomerByEmail,
  getCustomerById,
  getCustomerInvoices,
  getCustomerOrders,
  getCustomerReturns,
  getCustomerReviews,
  getCustomerSummary,
  listCustomers,
  updateCustomer,
  updateCustomerStatus
} from "../services/customer.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { CustomerActivityQuery, CustomerMeQuery, CustomerSummaryQuery, ListCustomersQuery } from "../validations/customer.validation.js";

const adminUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const listCustomersController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customers fetched successfully", await listCustomers(req.query as unknown as ListCustomersQuery, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const getCustomerByIdController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer fetched successfully", { customer: await getCustomerById(req.params.id ?? "", adminUserId(req)) });
  } catch (error) {
    next(error);
  }
};

export const getCustomerByEmailController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer fetched successfully", { customer: await getCustomerByEmail(req.params.email ?? "", adminUserId(req)) });
  } catch (error) {
    next(error);
  }
};

export const updateCustomerController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer updated successfully", await updateCustomer(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const updateCustomerStatusController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer status updated successfully", await updateCustomerStatus(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const getCustomerOrdersController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer orders fetched successfully", await getCustomerOrders(req.params.id ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getCustomerInvoicesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer invoices fetched successfully", await getCustomerInvoices(req.params.id ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getCustomerReturnsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer return/refund requests fetched successfully", await getCustomerReturns(req.params.id ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getCustomerReviewsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer reviews fetched successfully", await getCustomerReviews(req.params.id ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getCustomerActivityController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer activity fetched successfully", await getCustomerActivity(req.params.id ?? "", req.query as unknown as CustomerActivityQuery));
  } catch (error) {
    next(error);
  }
};

export const getCustomerSummaryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer summary fetched successfully", await getCustomerSummary(req.query as unknown as CustomerSummaryQuery));
  } catch (error) {
    next(error);
  }
};

export const getCustomerMeController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer account fetched successfully", await getAuthenticatedCustomerAccount(adminUserId(req), req.query as unknown as CustomerMeQuery));
  } catch (error) {
    next(error);
  }
};
