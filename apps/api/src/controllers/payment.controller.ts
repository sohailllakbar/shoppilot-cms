import type { Request, RequestHandler } from "express";
import {
  createPaymentTransaction,
  deletePaymentTransaction,
  getPaymentHistory,
  getPaymentSummary,
  getPaymentTransactionById,
  getPaymentsByInvoice,
  getPaymentsByOrder,
  listPaymentTransactions,
  markPaymentAsFailed,
  markPaymentAsPaid,
  markPaymentAsRefunded,
  updatePaymentStatus,
  updatePaymentTransaction
} from "../services/payment.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { DeletePaymentQuery, ListPaymentsQuery, PaymentHistoryQuery, PaymentSummaryQuery } from "../validations/payment.validation.js";

const adminUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const createPaymentTransactionController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Payment transaction created successfully", { payment: await createPaymentTransaction(req.body, adminUserId(req)) });
  } catch (error) {
    next(error);
  }
};

export const listPaymentTransactionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment transactions fetched successfully", await listPaymentTransactions(req.query as unknown as ListPaymentsQuery));
  } catch (error) {
    next(error);
  }
};

export const getPaymentTransactionByIdController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment transaction fetched successfully", { payment: await getPaymentTransactionById(req.params.id ?? "") });
  } catch (error) {
    next(error);
  }
};

export const getPaymentsByOrderController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Order payment transactions fetched successfully", await getPaymentsByOrder(req.params.orderId ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getPaymentsByInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Invoice payment transactions fetched successfully", await getPaymentsByInvoice(req.params.invoiceId ?? ""));
  } catch (error) {
    next(error);
  }
};

export const updatePaymentTransactionController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment transaction updated successfully", { payment: await updatePaymentTransaction(req.params.id ?? "", req.body, adminUserId(req)) });
  } catch (error) {
    next(error);
  }
};

export const updatePaymentStatusController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment status updated successfully", await updatePaymentStatus(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const markPaymentAsPaidController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment marked as paid successfully", await markPaymentAsPaid(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const markPaymentAsFailedController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment marked as failed successfully", await markPaymentAsFailed(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const markPaymentAsRefundedController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment marked as refunded successfully", await markPaymentAsRefunded(req.params.id ?? "", req.body, adminUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const getPaymentSummaryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment summary fetched successfully", await getPaymentSummary(req.query as unknown as PaymentSummaryQuery));
  } catch (error) {
    next(error);
  }
};

export const getPaymentHistoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Payment history fetched successfully", await getPaymentHistory(req.params.id ?? "", req.query as unknown as PaymentHistoryQuery));
  } catch (error) {
    next(error);
  }
};

export const deletePaymentTransactionController: RequestHandler = async (req, res, next) => {
  try {
    await deletePaymentTransaction(req.params.id ?? "", req.query as unknown as DeletePaymentQuery, adminUserId(req));
    sendSuccess(res, 200, "Payment transaction deleted successfully");
  } catch (error) {
    next(error);
  }
};
