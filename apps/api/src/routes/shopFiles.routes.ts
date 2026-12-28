import { Router } from "express";
import { customersFileController, ordersFileController } from "../controllers/shopFiles.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { customersFileSchema, ordersFileSchema } from "../validations/shopFiles.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const shopFilesRoutes = Router();

// To look at orders and people is one thing. To carry all of them away is for owners and managers only.
shopFilesRoutes.get("/orders", ...adminOnly, requirePermission("orders", "manage"), validate(ordersFileSchema), ordersFileController);
shopFilesRoutes.get("/customers", ...adminOnly, requirePermission("customers", "manage"), validate(customersFileSchema), customersFileController);
