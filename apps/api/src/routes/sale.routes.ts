import { Router } from "express";
import { createSaleController, deleteSaleController, getRealOffersController, listSalesController, previewSaleController, updateSaleController } from "../controllers/sale.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createSaleSchema, previewSaleSchema, saleIdSchema, updateSaleSchema } from "../validations/sale.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const saleRoutes = Router();

saleRoutes.get("/", ...canView, listSalesController);
saleRoutes.get("/offers", ...canView, getRealOffersController);
saleRoutes.post("/preview", ...canView, validate(previewSaleSchema), previewSaleController);
saleRoutes.post("/", ...canManage, validate(createSaleSchema), createSaleController);
saleRoutes.patch("/:id", ...canManage, validate(updateSaleSchema), updateSaleController);
saleRoutes.delete("/:id", ...canManage, validate(saleIdSchema), deleteSaleController);
