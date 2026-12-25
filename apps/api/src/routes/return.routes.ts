import { Router } from "express";
import {
  approveReturnRequestController,
  createReturnRequestController,
  deleteReturnRequestController,
  getReturnRequestByIdController,
  getReturnRequestSummaryController,
  getReturnRequestsByCustomerController,
  getReturnRequestsByOrderController,
  listReturnRequestsController,
  markRefundProcessedController,
  markReturnReceivedController,
  rejectReturnRequestController,
  updateReturnRequestController,
  updateReturnRequestStatusController
} from "../controllers/return.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  approveReturnRequestSchema,
  createReturnRequestSchema,
  deleteReturnRequestSchema,
  listReturnRequestsSchema,
  markReturnReceivedSchema,
  markReturnRefundedSchema,
  rejectReturnRequestSchema,
  returnRequestCustomerSchema,
  returnRequestIdSchema,
  returnRequestOrderSchema,
  returnRequestSummarySchema,
  updateReturnRequestSchema,
  updateReturnRequestStatusSchema
} from "../validations/return.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
// Returns/refunds are the same "orders manage" (Owner/Manager only)
// financial action as invoice/payment routes.
const canView = [...adminOnly, requirePermission("orders", "view")];
const canManage = [...adminOnly, requirePermission("orders", "manage")];
export const returnRoutes = Router();

returnRoutes.post("/", ...canManage, validate(createReturnRequestSchema), createReturnRequestController);
returnRoutes.get("/summary", ...canView, validate(returnRequestSummarySchema), getReturnRequestSummaryController);
returnRoutes.get("/order/:orderId", ...canView, validate(returnRequestOrderSchema), getReturnRequestsByOrderController);
returnRoutes.get("/customer/:email", ...canView, validate(returnRequestCustomerSchema), getReturnRequestsByCustomerController);
returnRoutes.get("/", ...canView, validate(listReturnRequestsSchema), listReturnRequestsController);
returnRoutes.patch("/:id/status", ...canManage, validate(updateReturnRequestStatusSchema), updateReturnRequestStatusController);
returnRoutes.patch("/:id/approve", ...canManage, validate(approveReturnRequestSchema), approveReturnRequestController);
returnRoutes.patch("/:id/reject", ...canManage, validate(rejectReturnRequestSchema), rejectReturnRequestController);
returnRoutes.patch("/:id/mark-received", ...canManage, validate(markReturnReceivedSchema), markReturnReceivedController);
returnRoutes.patch("/:id/mark-refunded", ...canManage, validate(markReturnRefundedSchema), markRefundProcessedController);
returnRoutes.get("/:id", ...canView, validate(returnRequestIdSchema), getReturnRequestByIdController);
returnRoutes.patch("/:id", ...canManage, validate(updateReturnRequestSchema), updateReturnRequestController);
returnRoutes.delete("/:id", ...canManage, validate(deleteReturnRequestSchema), deleteReturnRequestController);
