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
import { requirePermission } from "../middleware/permission.middleware.js";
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
// Payments (marking paid/failed/refunded) are financial actions — "orders
// manage" (Owner/Manager only), same reasoning as invoice.routes.ts.
const canView = [...adminOnly, requirePermission("orders", "view")];
const canManage = [...adminOnly, requirePermission("orders", "manage")];

export const paymentRoutes = Router();

paymentRoutes.post("/", ...canManage, validate(createPaymentSchema), createPaymentTransactionController);
paymentRoutes.get("/summary", ...canView, validate(paymentSummarySchema), getPaymentSummaryController);
paymentRoutes.get("/order/:orderId", ...canView, validate(paymentOrderSchema), getPaymentsByOrderController);
paymentRoutes.get("/invoice/:invoiceId", ...canView, validate(paymentInvoiceSchema), getPaymentsByInvoiceController);
paymentRoutes.get("/", ...canView, validate(listPaymentsSchema), listPaymentTransactionsController);
paymentRoutes.patch("/:id/status", ...canManage, validate(updatePaymentStatusSchema), updatePaymentStatusController);
paymentRoutes.patch("/:id/mark-paid", ...canManage, validate(markPaymentPaidSchema), markPaymentAsPaidController);
paymentRoutes.patch("/:id/mark-failed", ...canManage, validate(markPaymentFailedSchema), markPaymentAsFailedController);
paymentRoutes.patch("/:id/mark-refunded", ...canManage, validate(markPaymentRefundedSchema), markPaymentAsRefundedController);
paymentRoutes.get("/:id/history", ...canView, validate(paymentHistorySchema), getPaymentHistoryController);
paymentRoutes.get("/:id", ...canView, validate(paymentIdSchema), getPaymentTransactionByIdController);
paymentRoutes.patch("/:id", ...canManage, validate(updatePaymentSchema), updatePaymentTransactionController);
paymentRoutes.delete("/:id", ...canManage, validate(deletePaymentSchema), deletePaymentTransactionController);
