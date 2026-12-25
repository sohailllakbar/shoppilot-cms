import { Router } from "express";
import {
  cancelInvoiceController,
  createInvoiceController,
  createInvoiceForOrderController,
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
import { requirePermission } from "../middleware/permission.middleware.js";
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

// Invoices are financial records tied to orders — "orders view" (every
// tier) / "orders manage" (Owner/Manager only) is the same split the spec
// draws for refunds, and invoices are exactly that kind of action.
const canView = requirePermission("orders", "view");
const canManage = requirePermission("orders", "manage");

invoiceRoutes.get("/summary", canView, validate(invoiceSummarySchema), getInvoiceSummaryController);
invoiceRoutes.get("/number/:invoiceNumber", canView, validate(invoiceNumberSchema), getInvoiceByNumberController);
invoiceRoutes.get("/order/:orderId", canView, validate(invoiceOrderSchema), getInvoicesByOrderController);
invoiceRoutes.post("/order/:orderId", canManage, validate(invoiceOrderSchema), createInvoiceForOrderController);
invoiceRoutes.post("/", canManage, validate(createInvoiceSchema), createInvoiceController);
invoiceRoutes.get("/", canView, validate(listInvoicesSchema), listInvoicesController);
invoiceRoutes.patch("/:id/status", canManage, validate(updateInvoiceStatusSchema), updateInvoiceStatusController);
invoiceRoutes.patch("/:id/mark-paid", canManage, validate(markInvoicePaidSchema), markInvoicePaidController);
invoiceRoutes.patch("/:id/mark-unpaid", canManage, validate(markInvoiceUnpaidSchema), markInvoiceUnpaidController);
invoiceRoutes.patch("/:id/cancel", canManage, validate(cancelInvoiceSchema), cancelInvoiceController);
invoiceRoutes.get("/:id", canView, validate(invoiceIdSchema), getInvoiceByIdController);
invoiceRoutes.patch("/:id", canManage, validate(updateInvoiceSchema), updateInvoiceController);
invoiceRoutes.delete("/:id", canManage, validate(deleteInvoiceSchema), deleteInvoiceController);
