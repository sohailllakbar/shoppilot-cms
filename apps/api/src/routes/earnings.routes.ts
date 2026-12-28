import { Router } from "express";
import {
  createExpenseController,
  deleteExpenseController,
  getMonthEarningsController,
  getOrderEarningsController,
  listCostsController,
  saveCostsController,
  saveOrderParcelController,
  saveParcelCostsController,
  updateExpenseController
} from "../controllers/earnings.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createExpenseSchema,
  deleteExpenseSchema,
  listCostsSchema,
  monthEarningsSchema,
  orderEarningsSchema,
  saveCostsSchema,
  saveOrderParcelSchema,
  saveParcelCostsSchema,
  updateExpenseSchema
} from "../validations/earnings.validation.js";

/** What a shop pays, and what is left of its sales. Nothing here is for shoppers. */
export const earningsRoutes = Router();
earningsRoutes.use(authenticate, authorizeRoles("super_admin", "store_admin"));

const canView = requirePermission("analytics", "view");
/** Who may change the numbers behind it. */
const canManage = requirePermission("settings", "manage");

earningsRoutes.get("/", canView, validate(monthEarningsSchema), getMonthEarningsController);
earningsRoutes.get("/costs", requirePermission("products", "view"), validate(listCostsSchema), listCostsController);
earningsRoutes.put("/costs", requirePermission("products", "manage"), validate(saveCostsSchema), saveCostsController);
earningsRoutes.put("/parcels", canManage, validate(saveParcelCostsSchema), saveParcelCostsController);
earningsRoutes.get("/orders/:id", canView, validate(orderEarningsSchema), getOrderEarningsController);
earningsRoutes.put("/orders/:id", requirePermission("orders", "manage"), validate(saveOrderParcelSchema), saveOrderParcelController);
earningsRoutes.post("/expenses", canManage, validate(createExpenseSchema), createExpenseController);
earningsRoutes.patch("/expenses/:id", canManage, validate(updateExpenseSchema), updateExpenseController);
earningsRoutes.delete("/expenses/:id", canManage, validate(deleteExpenseSchema), deleteExpenseController);
