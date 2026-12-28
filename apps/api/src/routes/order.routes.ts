import { Router } from "express";
import {
  askInAdvanceController,
  cameBackController,
  createOrderController,
  deleteOrderController,
  getOrderController,
  listOrdersController,
  markOrderPaidController,
  orderSummaryController,
  recordAdvanceController,
  requestReturnController,
  sayPaidController,
  trackOrderController,
  undoOrderPaymentController,
  updateOrderStatusController
} from "../controllers/order.controller.js";
import { listCouriersController } from "../controllers/courier.controller.js";
import { findPeopleController, quoteByHandController, takeByHandController } from "../controllers/orderByHand.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  advanceSchema,
  askAdvanceSchema,
  cameBackSchema,
  createOrderSchema,
  getOrderByIdSchema,
  listOrdersSchema,
  markOrderPaidSchema,
  requestReturnSchema,
  sayPaidSchema,
  trackOrderSchema,
  updateOrderStatusSchema
} from "../validations/order.validation.js";
import { findPeopleSchema, quoteByHandSchema, takeByHandSchema } from "../validations/orderByHand.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
// RBAC Phase 2's first enforcement target (see the "Staff Permission Tiers"
// spec) — every tier can view orders; updating status is a narrower grant
// that includes Staff; only Owner/Manager can do anything destructive.
const canView = [...adminOnly, requirePermission("orders", "view")];
const canUpdateStatus = [...adminOnly, requirePermission("orderStatus", "manage")];
const canManage = [...adminOnly, requirePermission("orders", "manage")];

export const orderRoutes = Router();

// Public, so guesses are kept slow.
orderRoutes.post("/track", rateLimit({ limit: 15, windowMs: 10 * 60 * 1000 }), validate(trackOrderSchema), trackOrderController);
orderRoutes.post("/track/return", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(requestReturnSchema), requestReturnController);
orderRoutes.post("/track/paid", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(sayPaidSchema), sayPaidController);
// Staff only: this accepts prices and payment status from the caller. Shoppers order
// through /api/checkout, which works out every amount on the server.
orderRoutes.post("/", ...canManage, validate(createOrderSchema), createOrderController);
orderRoutes.get("/", ...canView, validate(listOrdersSchema), listOrdersController);
orderRoutes.get("/summary", ...canView, orderSummaryController);
orderRoutes.get("/couriers", ...canView, listCouriersController);
// Orders that somebody in the shop writes down. The server works out every amount, so everybody who packs may do it.
orderRoutes.get("/by-hand/people", ...canUpdateStatus, validate(findPeopleSchema), findPeopleController);
orderRoutes.post("/by-hand/quote", ...canUpdateStatus, validate(quoteByHandSchema), quoteByHandController);
orderRoutes.post("/by-hand", ...canUpdateStatus, validate(takeByHandSchema), takeByHandController);
orderRoutes.get("/:id", ...canView, validate(getOrderByIdSchema), getOrderController);
orderRoutes.patch(
  "/:id/status",
  ...canUpdateStatus,
  validate(updateOrderStatusSchema),
  updateOrderStatusController
);
orderRoutes.patch("/:id/came-back", ...canUpdateStatus, validate(cameBackSchema), cameBackController);
orderRoutes.patch("/:id/ask-advance", ...canUpdateStatus, validate(askAdvanceSchema), askInAdvanceController);
// Recording money is for Owner/Manager only, like every other payment action.
orderRoutes.patch("/:id/mark-paid", ...canManage, validate(markOrderPaidSchema), markOrderPaidController);
orderRoutes.post("/:id/advance", ...canManage, validate(advanceSchema), recordAdvanceController);
orderRoutes.patch("/:id/undo-payment", ...canManage, validate(getOrderByIdSchema), undoOrderPaymentController);
orderRoutes.delete("/:id", ...canManage, validate(getOrderByIdSchema), deleteOrderController);
