import { Router } from "express";
import {
  getCustomerMeController,
  getCustomerActivityController,
  getCustomerByEmailController,
  getCustomerByIdController,
  getCustomerInvoicesController,
  getCustomerOrdersController,
  getCustomerReturnsController,
  getCustomerReviewsController,
  getCustomerSummaryController,
  listCustomersController,
  updateCustomerController,
  updateCustomerStatusController
} from "../controllers/customer.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  customerActivitySchema,
  customerEmailSchema,
  customerIdSchema,
  customerMeSchema,
  customerSummarySchema,
  listCustomersSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema
} from "../validations/customer.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const customerOnly = [authenticate, authorizeRoles("customer")];

export const customerRoutes = Router();

customerRoutes.get("/summary", ...adminOnly, validate(customerSummarySchema), getCustomerSummaryController);
customerRoutes.get("/me", ...customerOnly, validate(customerMeSchema), getCustomerMeController);
customerRoutes.get("/email/:email", ...adminOnly, validate(customerEmailSchema), getCustomerByEmailController);
customerRoutes.get("/", ...adminOnly, validate(listCustomersSchema), listCustomersController);
customerRoutes.get("/:id/orders", ...adminOnly, validate(customerIdSchema), getCustomerOrdersController);
customerRoutes.get("/:id/invoices", ...adminOnly, validate(customerIdSchema), getCustomerInvoicesController);
customerRoutes.get("/:id/returns", ...adminOnly, validate(customerIdSchema), getCustomerReturnsController);
customerRoutes.get("/:id/reviews", ...adminOnly, validate(customerIdSchema), getCustomerReviewsController);
customerRoutes.get("/:id/activity", ...adminOnly, validate(customerActivitySchema), getCustomerActivityController);
customerRoutes.patch("/:id/status", ...adminOnly, validate(updateCustomerStatusSchema), updateCustomerStatusController);
customerRoutes.get("/:id", ...adminOnly, validate(customerIdSchema), getCustomerByIdController);
customerRoutes.patch("/:id", ...adminOnly, validate(updateCustomerSchema), updateCustomerController);
