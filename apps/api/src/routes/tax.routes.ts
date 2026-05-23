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
  updateTaxRuleController,
  updateTaxRuleStatusController
} from "../controllers/tax.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  activeTaxRulesSchema,
  calculateTaxSchema,
  createTaxRuleSchema,
  getTaxRuleByIdSchema,
  listTaxRulesSchema,
  updateTaxRuleSchema,
  updateTaxRuleStatusSchema
} from "../validations/tax.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
export const taxRoutes = Router();

taxRoutes.get("/rules/active", validate(activeTaxRulesSchema), listActiveTaxRulesController);
taxRoutes.post("/calculate", validate(calculateTaxSchema), calculateTaxController);
taxRoutes.post("/checkout-preview", validate(calculateTaxSchema), checkoutPreviewController);
taxRoutes.get("/summary", ...adminOnly, getTaxSummaryController);
taxRoutes.post("/rules", ...adminOnly, validate(createTaxRuleSchema), createTaxRuleController);
taxRoutes.get("/rules", ...adminOnly, validate(listTaxRulesSchema), listTaxRulesController);
taxRoutes.patch("/rules/:id/status", ...adminOnly, validate(updateTaxRuleStatusSchema), updateTaxRuleStatusController);
taxRoutes.get("/rules/:id", ...adminOnly, validate(getTaxRuleByIdSchema), getTaxRuleByIdController);
taxRoutes.patch("/rules/:id", ...adminOnly, validate(updateTaxRuleSchema), updateTaxRuleController);
taxRoutes.delete("/rules/:id", ...adminOnly, validate(getTaxRuleByIdSchema), deleteTaxRuleController);
