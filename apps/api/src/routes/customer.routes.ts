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
import { requirePermission } from "../middleware/permission.middleware.js";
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
const canView = [...adminOnly, requirePermission("customers", "view")];
const canManage = [...adminOnly, requirePermission("customers", "manage")];

export const customerRoutes = Router();

customerRoutes.get("/summary", ...canView, validate(customerSummarySchema), getCustomerSummaryController);
customerRoutes.get("/me", ...customerOnly, validate(customerMeSchema), getCustomerMeController);
customerRoutes.get("/email/:email", ...canView, validate(customerEmailSchema), getCustomerByEmailController);
customerRoutes.get("/", ...canView, validate(listCustomersSchema), listCustomersController);
customerRoutes.get("/:id/orders", ...canView, validate(customerIdSchema), getCustomerOrdersController);
customerRoutes.get("/:id/invoices", ...canView, validate(customerIdSchema), getCustomerInvoicesController);
customerRoutes.get("/:id/returns", ...canView, validate(customerIdSchema), getCustomerReturnsController);
customerRoutes.get("/:id/reviews", ...canView, validate(customerIdSchema), getCustomerReviewsController);
customerRoutes.get("/:id/activity", ...canView, validate(customerActivitySchema), getCustomerActivityController);
customerRoutes.patch("/:id/status", ...canManage, validate(updateCustomerStatusSchema), updateCustomerStatusController);
customerRoutes.get("/:id", ...canView, validate(customerIdSchema), getCustomerByIdController);
customerRoutes.patch("/:id", ...canManage, validate(updateCustomerSchema), updateCustomerController);
