import { Router } from "express";
import {
  cancelInvoiceController,
  createInvoiceController,
  deleteInvoiceController,
  getInvoiceByIdController,
  getInvoiceByNumberController,
  getInvoiceSummaryController,
  getInvoicesByOrderController,
  listInvoicesController,
  markInvoicePaidController,
  markInvoiceUnpaidController,
  updateInvoiceController,
  updateInvoiceStatusController
} from "../controllers/invoice.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  cancelInvoiceSchema,
  createInvoiceSchema,
  deleteInvoiceSchema,
  invoiceIdSchema,
  invoiceNumberSchema,
  invoiceOrderSchema,
  invoiceSummarySchema,
  listInvoicesSchema,
  markInvoicePaidSchema,
  markInvoiceUnpaidSchema,
  updateInvoiceSchema,
  updateInvoiceStatusSchema
} from "../validations/invoice.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
export const invoiceRoutes = Router();

invoiceRoutes.use(...adminOnly);
invoiceRoutes.get("/summary", validate(invoiceSummarySchema), getInvoiceSummaryController);
invoiceRoutes.get("/number/:invoiceNumber", validate(invoiceNumberSchema), getInvoiceByNumberController);
invoiceRoutes.get("/order/:orderId", validate(invoiceOrderSchema), getInvoicesByOrderController);
invoiceRoutes.post("/", validate(createInvoiceSchema), createInvoiceController);
invoiceRoutes.get("/", validate(listInvoicesSchema), listInvoicesController);
invoiceRoutes.patch("/:id/status", validate(updateInvoiceStatusSchema), updateInvoiceStatusController);
invoiceRoutes.patch("/:id/mark-paid", validate(markInvoicePaidSchema), markInvoicePaidController);
invoiceRoutes.patch("/:id/mark-unpaid", validate(markInvoiceUnpaidSchema), markInvoiceUnpaidController);
invoiceRoutes.patch("/:id/cancel", validate(cancelInvoiceSchema), cancelInvoiceController);
invoiceRoutes.get("/:id", validate(invoiceIdSchema), getInvoiceByIdController);
invoiceRoutes.patch("/:id", validate(updateInvoiceSchema), updateInvoiceController);
invoiceRoutes.delete("/:id", validate(deleteInvoiceSchema), deleteInvoiceController);
