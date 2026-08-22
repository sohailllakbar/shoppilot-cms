import { Router } from "express";
import {
  createOrderController,
  deleteOrderController,
  getOrderController,
  listOrdersController,
  orderSummaryController,
  updateOrderStatusController
} from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createOrderSchema,
  getOrderByIdSchema,
  listOrdersSchema,
  updateOrderStatusSchema
} from "../validations/order.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
// RBAC Phase 2's first enforcement target (see the "Staff Permission Tiers"
// spec) — every tier can view orders; updating status is a narrower grant
// that includes Staff; only Owner/Manager can do anything destructive.
const canView = [...adminOnly, requirePermission("orders", "view")];
const canUpdateStatus = [...adminOnly, requirePermission("orderStatus", "manage")];
const canManage = [...adminOnly, requirePermission("orders", "manage")];

export const orderRoutes = Router();

orderRoutes.post("/", validate(createOrderSchema), createOrderController);
orderRoutes.get("/", ...canView, validate(listOrdersSchema), listOrdersController);
orderRoutes.get("/summary", ...canView, orderSummaryController);
orderRoutes.get("/:id", ...canView, validate(getOrderByIdSchema), getOrderController);
orderRoutes.patch(
  "/:id/status",
  ...canUpdateStatus,
  validate(updateOrderStatusSchema),
  updateOrderStatusController
);
orderRoutes.delete("/:id", ...canManage, validate(getOrderByIdSchema), deleteOrderController);
