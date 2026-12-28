import { Router } from "express";
import {
  adjustStockController,
  createInventoryController,
  deleteInventoryController,
  getInventoryByIdController,
  getInventoryByProductController,
  listInventoryController,
  listInventoryHistoryController,
  listLowStockInventoryController,
  listOutOfStockInventoryController,
  listStockChangesController,
  listStockShelfController,
  releaseReservedStockController,
  reserveStockController,
  restockInventoryController,
  setStockController,
  updateInventoryController,
  updateInventoryStatusController
} from "../controllers/inventory.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  adjustStockSchema,
  createInventorySchema,
  deleteInventorySchema,
  getInventoryByIdSchema,
  getInventoryByProductSchema,
  inventoryHistoryQuerySchema,
  listInventorySchema,
  listLowStockInventorySchema,
  listStockShelfSchema,
  releaseInventorySchema,
  reserveInventorySchema,
  restockInventorySchema,
  setStockSchema,
  stockChangesSchema,
  updateInventorySchema,
  updateInventoryStatusSchema
} from "../validations/inventory.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const inventoryRoutes = Router();

inventoryRoutes.use(...adminOnly);

const canView = requirePermission("products", "view");
const canManage = requirePermission("products", "manage");

inventoryRoutes.post("/", canManage, validate(createInventorySchema), createInventoryController);
inventoryRoutes.get("/", canView, validate(listInventorySchema), listInventoryController);
inventoryRoutes.get("/shelf", canView, validate(listStockShelfSchema), listStockShelfController);
inventoryRoutes.patch("/shelf", canManage, validate(setStockSchema), setStockController);
inventoryRoutes.get("/shelf/:productId/changes", canView, validate(stockChangesSchema), listStockChangesController);
inventoryRoutes.get("/low-stock", canView, validate(listLowStockInventorySchema), listLowStockInventoryController);
inventoryRoutes.get("/out-of-stock", canView, validate(listLowStockInventorySchema), listOutOfStockInventoryController);
inventoryRoutes.get("/product/:productId", canView, validate(getInventoryByProductSchema), getInventoryByProductController);
inventoryRoutes.get("/:id/history", canView, validate(inventoryHistoryQuerySchema), listInventoryHistoryController);
inventoryRoutes.patch("/:id/adjust", canManage, validate(adjustStockSchema), adjustStockController);
inventoryRoutes.patch("/:id/restock", canManage, validate(restockInventorySchema), restockInventoryController);
inventoryRoutes.patch("/:id/reserve", canManage, validate(reserveInventorySchema), reserveStockController);
inventoryRoutes.patch("/:id/release", canManage, validate(releaseInventorySchema), releaseReservedStockController);
inventoryRoutes.patch("/:id/status", canManage, validate(updateInventoryStatusSchema), updateInventoryStatusController);
inventoryRoutes.get("/:id", canView, validate(getInventoryByIdSchema), getInventoryByIdController);
inventoryRoutes.patch("/:id", canManage, validate(updateInventorySchema), updateInventoryController);
inventoryRoutes.delete("/:id", canManage, validate(deleteInventorySchema), deleteInventoryController);
