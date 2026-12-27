import { Router } from "express";
import { createStockRequestController, deleteStockRequestController, listStockRequestsController, updateStockRequestController } from "../controllers/stockRequest.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createStockRequestSchema, listStockRequestsSchema, stockRequestIdSchema, updateStockRequestSchema } from "../validations/stockRequest.validation.js";

const staff = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const stockRequestRoutes = Router();

stockRequestRoutes.post("/", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(createStockRequestSchema), createStockRequestController);
stockRequestRoutes.get("/", ...staff, requirePermission("orders", "view"), validate(listStockRequestsSchema), listStockRequestsController);
// Whoever writes to the customer may also note that it is done.
stockRequestRoutes.patch("/:id", ...staff, requirePermission("customerContact", "manage"), validate(updateStockRequestSchema), updateStockRequestController);
stockRequestRoutes.delete("/:id", ...staff, requirePermission("orders", "manage"), validate(stockRequestIdSchema), deleteStockRequestController);
