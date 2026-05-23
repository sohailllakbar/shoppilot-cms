import { Router } from "express";
import {
  createPaymentTransactionController,
  deletePaymentTransactionController,
  getPaymentHistoryController,
  getPaymentSummaryController,
  getPaymentTransactionByIdController,
  getPaymentsByInvoiceController,
  getPaymentsByOrderController,
  listPaymentTransactionsController,
  markPaymentAsFailedController,
  markPaymentAsPaidController,
  markPaymentAsRefundedController,
  updatePaymentStatusController,
  updatePaymentTransactionController
} from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createPaymentSchema,
  deletePaymentSchema,
  listPaymentsSchema,
  markPaymentFailedSchema,
  paymentHistorySchema,
  markPaymentPaidSchema,
  markPaymentRefundedSchema,
  paymentIdSchema,
  paymentInvoiceSchema,
  paymentOrderSchema,
  paymentSummarySchema,
  updatePaymentSchema,
  updatePaymentStatusSchema
} from "../validations/payment.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const paymentRoutes = Router();

paymentRoutes.post("/", ...adminOnly, validate(createPaymentSchema), createPaymentTransactionController);
paymentRoutes.get("/summary", ...adminOnly, validate(paymentSummarySchema), getPaymentSummaryController);
paymentRoutes.get("/order/:orderId", ...adminOnly, validate(paymentOrderSchema), getPaymentsByOrderController);
paymentRoutes.get("/invoice/:invoiceId", ...adminOnly, validate(paymentInvoiceSchema), getPaymentsByInvoiceController);
paymentRoutes.get("/", ...adminOnly, validate(listPaymentsSchema), listPaymentTransactionsController);
paymentRoutes.patch("/:id/status", ...adminOnly, validate(updatePaymentStatusSchema), updatePaymentStatusController);
paymentRoutes.patch("/:id/mark-paid", ...adminOnly, validate(markPaymentPaidSchema), markPaymentAsPaidController);
paymentRoutes.patch("/:id/mark-failed", ...adminOnly, validate(markPaymentFailedSchema), markPaymentAsFailedController);
paymentRoutes.patch("/:id/mark-refunded", ...adminOnly, validate(markPaymentRefundedSchema), markPaymentAsRefundedController);
paymentRoutes.get("/:id/history", ...adminOnly, validate(paymentHistorySchema), getPaymentHistoryController);
paymentRoutes.get("/:id", ...adminOnly, validate(paymentIdSchema), getPaymentTransactionByIdController);
paymentRoutes.patch("/:id", ...adminOnly, validate(updatePaymentSchema), updatePaymentTransactionController);
paymentRoutes.delete("/:id", ...adminOnly, validate(deletePaymentSchema), deletePaymentTransactionController);
