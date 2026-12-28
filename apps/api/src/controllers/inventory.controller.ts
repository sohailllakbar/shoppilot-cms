import type { Request, RequestHandler } from "express";
import {
  adjustStock,
  createInventory,
  deleteInventory,
  getInventoryById,
  getInventoryByProduct,
  listInventory,
  listInventoryHistory,
  listLowStockInventory,
  listOutOfStockInventory,
  releaseReservedStock,
  reserveStock,
  restockInventory,
  updateInventory,
  updateInventoryStatus
} from "../services/inventory.service.js";
import { listStockChanges, listStockShelf, setStock } from "../services/stockShelf.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  DeleteInventoryQuery,
  InventoryHistoryQuery,
  ListInventoryQuery,
  ListLowStockInventoryQuery,
  ListStockShelfQuery
} from "../validations/inventory.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

const readId = (req: Request) => req.params.id ?? "";

export const listStockShelfController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Stock fetched successfully", await listStockShelf(req.query as unknown as ListStockShelfQuery));
  } catch (error) {
    next(error);
  }
};

export const setStockController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Stock saved", await setStock(req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const listStockChangesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Stock changes fetched successfully", await listStockChanges(req.params.productId ?? ""));
  } catch (error) {
    next(error);
  }
};

export const createInventoryController: RequestHandler = async (req, res, next) => {
  try {
    const inventory = await createInventory(req.body, readAuthUserId(req));
    sendSuccess(res, 201, "Inventory record created successfully", { inventory });
  } catch (error) {
    next(error);
  }
};

export const listInventoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Inventory records fetched successfully", await listInventory(req.query as unknown as ListInventoryQuery));
  } catch (error) {
    next(error);
  }
};

export const listLowStockInventoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Low stock inventory fetched successfully", await listLowStockInventory(req.query as unknown as ListLowStockInventoryQuery));
  } catch (error) {
    next(error);
  }
};

export const listOutOfStockInventoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Out of stock inventory fetched successfully", await listOutOfStockInventory(req.query as unknown as ListLowStockInventoryQuery));
  } catch (error) {
    next(error);
  }
};

export const getInventoryByIdController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Inventory record fetched successfully", { inventory: await getInventoryById(readId(req)) });
  } catch (error) {
    next(error);
  }
};

export const getInventoryByProductController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Product inventory fetched successfully", { inventory: await getInventoryByProduct(req.params.productId ?? "") });
  } catch (error) {
    next(error);
  }
};

export const updateInventoryController: RequestHandler = async (req, res, next) => {
  try {
    const { inventory } = await updateInventory(readId(req), req.body, readAuthUserId(req));
    sendSuccess(res, 200, "Inventory record updated successfully", { inventory });
  } catch (error) {
    next(error);
  }
};

export const adjustStockController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Stock adjusted successfully", await adjustStock(readId(req), req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const restockInventoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Inventory restocked successfully", await restockInventory(readId(req), req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const reserveStockController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Stock reserved successfully", await reserveStock(readId(req), req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const releaseReservedStockController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Reserved stock released successfully", await releaseReservedStock(readId(req), req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const updateInventoryStatusController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Inventory status updated successfully", await updateInventoryStatus(readId(req), req.body, readAuthUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const listInventoryHistoryController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Inventory history fetched successfully", await listInventoryHistory(readId(req), req.query as unknown as InventoryHistoryQuery));
  } catch (error) {
    next(error);
  }
};

export const deleteInventoryController: RequestHandler = async (req, res, next) => {
  try {
    await deleteInventory(readId(req), req.query as unknown as DeleteInventoryQuery, readAuthUserId(req));
    sendSuccess(res, 200, "Inventory record deleted successfully");
  } catch (error) {
    next(error);
  }
};
