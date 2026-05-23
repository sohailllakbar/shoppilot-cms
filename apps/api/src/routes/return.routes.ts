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
export const returnRoutes = Router();

returnRoutes.post("/", validate(createReturnRequestSchema), createReturnRequestController);
returnRoutes.get("/summary", ...adminOnly, validate(returnRequestSummarySchema), getReturnRequestSummaryController);
returnRoutes.get("/order/:orderId", ...adminOnly, validate(returnRequestOrderSchema), getReturnRequestsByOrderController);
returnRoutes.get("/customer/:email", ...adminOnly, validate(returnRequestCustomerSchema), getReturnRequestsByCustomerController);
returnRoutes.get("/", ...adminOnly, validate(listReturnRequestsSchema), listReturnRequestsController);
returnRoutes.patch("/:id/status", ...adminOnly, validate(updateReturnRequestStatusSchema), updateReturnRequestStatusController);
returnRoutes.patch("/:id/approve", ...adminOnly, validate(approveReturnRequestSchema), approveReturnRequestController);
returnRoutes.patch("/:id/reject", ...adminOnly, validate(rejectReturnRequestSchema), rejectReturnRequestController);
returnRoutes.patch("/:id/mark-received", ...adminOnly, validate(markReturnReceivedSchema), markReturnReceivedController);
returnRoutes.patch("/:id/mark-refunded", ...adminOnly, validate(markReturnRefundedSchema), markRefundProcessedController);
returnRoutes.get("/:id", ...adminOnly, validate(returnRequestIdSchema), getReturnRequestByIdController);
returnRoutes.patch("/:id", ...adminOnly, validate(updateReturnRequestSchema), updateReturnRequestController);
returnRoutes.delete("/:id", ...adminOnly, validate(deleteReturnRequestSchema), deleteReturnRequestController);
