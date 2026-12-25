import { Router } from "express";
import {
  calculateTaxController,
  checkoutPreviewController,
  createTaxRuleController,
  deleteTaxRuleController,
  getTaxRuleByIdController,
  getTaxSummaryController,
  listActiveTaxRulesController,
  listTaxRulesController,
  previewTaxController,
  updateTaxRuleController,
  updateTaxRuleStatusController
} from "../controllers/tax.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  activeTaxRulesSchema,
  calculateTaxSchema,
  createTaxRuleSchema,
  getTaxRuleByIdSchema,
  listTaxRulesSchema,
  previewTaxSchema,
  updateTaxRuleSchema,
  updateTaxRuleStatusSchema
} from "../validations/tax.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("settings", "view")];
const canManage = [...adminOnly, requirePermission("settings", "manage")];
export const taxRoutes = Router();

taxRoutes.get("/rules/active", validate(activeTaxRulesSchema), listActiveTaxRulesController);
taxRoutes.post("/calculate", ...canView, validate(calculateTaxSchema), calculateTaxController);
taxRoutes.post("/checkout-preview", validate(calculateTaxSchema), checkoutPreviewController);
taxRoutes.post("/preview", ...canView, validate(previewTaxSchema), previewTaxController);
taxRoutes.get("/summary", ...canView, getTaxSummaryController);
taxRoutes.post("/rules", ...canManage, validate(createTaxRuleSchema), createTaxRuleController);
taxRoutes.get("/rules", ...canView, validate(listTaxRulesSchema), listTaxRulesController);
taxRoutes.patch("/rules/:id/status", ...canManage, validate(updateTaxRuleStatusSchema), updateTaxRuleStatusController);
taxRoutes.get("/rules/:id", ...canView, validate(getTaxRuleByIdSchema), getTaxRuleByIdController);
taxRoutes.patch("/rules/:id", ...canManage, validate(updateTaxRuleSchema), updateTaxRuleController);
taxRoutes.delete("/rules/:id", ...canManage, validate(getTaxRuleByIdSchema), deleteTaxRuleController);
