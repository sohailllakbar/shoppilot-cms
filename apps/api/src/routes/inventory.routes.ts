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
  releaseReservedStockController,
  reserveStockController,
  restockInventoryController,
  updateInventoryController,
  updateInventoryStatusController
} from "../controllers/inventory.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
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
  releaseInventorySchema,
  reserveInventorySchema,
  restockInventorySchema,
  updateInventorySchema,
  updateInventoryStatusSchema
} from "../validations/inventory.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const inventoryRoutes = Router();

inventoryRoutes.use(...adminOnly);
inventoryRoutes.post("/", validate(createInventorySchema), createInventoryController);
inventoryRoutes.get("/", validate(listInventorySchema), listInventoryController);
inventoryRoutes.get("/low-stock", validate(listLowStockInventorySchema), listLowStockInventoryController);
inventoryRoutes.get("/out-of-stock", validate(listLowStockInventorySchema), listOutOfStockInventoryController);
inventoryRoutes.get("/product/:productId", validate(getInventoryByProductSchema), getInventoryByProductController);
inventoryRoutes.get("/:id/history", validate(inventoryHistoryQuerySchema), listInventoryHistoryController);
inventoryRoutes.patch("/:id/adjust", validate(adjustStockSchema), adjustStockController);
inventoryRoutes.patch("/:id/restock", validate(restockInventorySchema), restockInventoryController);
inventoryRoutes.patch("/:id/reserve", validate(reserveInventorySchema), reserveStockController);
inventoryRoutes.patch("/:id/release", validate(releaseInventorySchema), releaseReservedStockController);
inventoryRoutes.patch("/:id/status", validate(updateInventoryStatusSchema), updateInventoryStatusController);
inventoryRoutes.get("/:id", validate(getInventoryByIdSchema), getInventoryByIdController);
inventoryRoutes.patch("/:id", validate(updateInventorySchema), updateInventoryController);
inventoryRoutes.delete("/:id", validate(deleteInventorySchema), deleteInventoryController);
