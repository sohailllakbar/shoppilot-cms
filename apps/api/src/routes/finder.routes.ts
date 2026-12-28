import { Router } from "express";
import { findProductsController, getFinderController, getFinderForTeamController, saveFinderController } from "../controllers/finder.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { findProductsSchema, saveFinderSchema } from "../validations/finder.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const finderRoutes = Router();

finderRoutes.get("/", getFinderController);
finderRoutes.get("/products", validate(findProductsSchema), findProductsController);
finderRoutes.get("/edit", ...adminOnly, requirePermission("websiteBuilder", "view"), getFinderForTeamController);
finderRoutes.put("/", ...adminOnly, requirePermission("websiteBuilder", "manage"), validate(saveFinderSchema), saveFinderController);
