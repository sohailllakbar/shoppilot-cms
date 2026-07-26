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
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createOrderSchema,
  getOrderByIdSchema,
  listOrdersSchema,
  updateOrderStatusSchema
} from "../validations/order.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const orderRoutes = Router();

orderRoutes.post("/", validate(createOrderSchema), createOrderController);
orderRoutes.get("/", ...adminOnly, validate(listOrdersSchema), listOrdersController);
orderRoutes.get("/summary", ...adminOnly, orderSummaryController);
orderRoutes.get("/:id", ...adminOnly, validate(getOrderByIdSchema), getOrderController);
orderRoutes.patch(
  "/:id/status",
  ...adminOnly,
  validate(updateOrderStatusSchema),
  updateOrderStatusController
);
orderRoutes.delete("/:id", ...adminOnly, validate(getOrderByIdSchema), deleteOrderController);
