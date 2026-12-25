import { Router } from "express";
import { globalSearchController } from "../controllers/search.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { globalSearchSchema } from "../validations/search.validation.js";

export const searchRoutes = Router();

// Cross-entity lookup (products/orders/customers) is only ever meaningful
// for admin staff working across the whole store — never public. Gated on
// "orders view" (every tier has it); the service leaves out the products and
// customers of a tier that may not open those pages.
searchRoutes.get(
  "/",
  authenticate,
  authorizeRoles("super_admin", "store_admin"),
  requirePermission("orders", "view"),
  validate(globalSearchSchema),
  globalSearchController
);
