import type { QueryFilter, SortOrder, Types } from "mongoose";
import { InventoryHistoryModel, type InventoryHistory } from "../models/inventoryHistory.model.js";
import { InventoryModel, type Inventory, type stockStatuses } from "../models/inventory.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  AdjustStockInput,
  CreateInventoryInput,
  DeleteInventoryQuery,
  InventoryHistoryQuery,
  ListInventoryQuery,
  ListLowStockInventoryQuery,
  RestockInventoryInput,
  UpdateInventoryInput,
  UpdateInventoryStatusInput
} from "../validations/inventory.validation.js";

type StockStatus = (typeof stockStatuses)[number];

const populateProduct = { path: "product", select: "name slug images price category stock sku" };

const availableQuantity = (quantity: number, reservedQuantity: number) => Math.max(quantity - reservedQuantity, 0);
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const calculateStockStatus = (
  quantity: number,
  reservedQuantity: number,
  lowStockThreshold: number,
  currentStatus?: StockStatus
): StockStatus => {
  if (currentStatus === "discontinued") {
    return "discontinued";
  }

  const available = availableQuantity(quantity, reservedQuantity);

  if (quantity <= 0 || available <= 0) return "out_of_stock";
  if (available <= lowStockThreshold) return "low_stock";
  return "in_stock";
};

const createHistory = async (input: {
  inventory: Inventory;
  actionType: InventoryHistory["actionType"];
  quantityBefore: number;
  quantityChanged: number;
  quantityAfter: number;
  reservedBefore: number;
  reservedChanged: number;
  reservedAfter: number;
  reason?: string;
  note?: string;
  source?: InventoryHistory["source"];
  referenceType?: InventoryHistory["referenceType"];
  referenceId?: string | null;
  performedBy: string;
}) => {
  return InventoryHistoryModel.create({
    inventory: input.inventory._id,
    product: input.inventory.product,
    actionType: input.actionType,
    quantityBefore: input.quantityBefore,
    quantityChanged: input.quantityChanged,
    quantityAfter: input.quantityAfter,
    reservedBefore: input.reservedBefore,
    reservedChanged: input.reservedChanged,
    reservedAfter: input.reservedAfter,
    reason: input.reason ?? "",
    note: input.note ?? "",
    source: input.source ?? "admin",
    referenceType: input.referenceType ?? "manual",
    referenceId: input.referenceId ?? null,
    performedBy: input.performedBy
  });
};

const getInventoryOrThrow = async (id: string) => {
  const inventory = await InventoryModel.findById(id);

  if (!inventory) {
    throw new ApiError(404, "Inventory record not found");
  }

  return inventory;
};

const ensureProductExists = async (productId: string) => {
  const product = await ProductModel.exists({ _id: productId });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }
};

const ensureUniqueInventory = async (product: string, variantId: string, inventoryId?: string) => {
  const existingInventory = await InventoryModel.exists({
    ...(inventoryId ? { _id: { $ne: inventoryId } } : {}),
    product,
    variantId
  });

  if (existingInventory) {
    throw new ApiError(409, "Inventory record already exists for this product");
  }
};

const syncProductStock = async (inventory: Inventory) => {
  const available = availableQuantity(inventory.quantity, inventory.reservedQuantity);

  if (!inventory.variantId) {
    await ProductModel.updateOne({ _id: inventory.product }, { $set: { stock: available } });
    return;
  }

  await ProductModel.updateOne(
    { _id: inventory.product, "variants.id": inventory.variantId },
    { $set: { "variants.$.stock": available } }
  );

  const product = await ProductModel.findById(inventory.product).select("variants").lean<{ variants?: Array<{ stock?: number }> }>();
  if (!product?.variants?.length) return;

  const totalVariantStock = product.variants.reduce((sum, variant) => sum + Math.max(variant.stock ?? 0, 0), 0);
  await ProductModel.updateOne({ _id: inventory.product }, { $set: { stock: totalVariantStock } });
};

const buildInventoryFilter = async (query: ListInventoryQuery): Promise<QueryFilter<Inventory>> => {
  const filter: QueryFilter<Inventory> = {};

  if (query.stockStatus) filter.stockStatus = query.stockStatus;
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (query.product) filter.product = query.product;
  if (query.warehouseLocation) filter.warehouseLocation = new RegExp(escapeRegex(query.warehouseLocation), "i");
  if (query.supplierName) filter.supplierName = new RegExp(escapeRegex(query.supplierName), "i");

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    const matchingProducts = await ProductModel.find({
      $or: [{ name: searchPattern }, { slug: searchPattern }, { sku: searchPattern }]
    })
      .select("_id")
      .limit(100)
      .lean<{ _id: Types.ObjectId }[]>();
    const productIds = matchingProducts.map((product) => product._id);
    filter.$or = [
      { sku: searchPattern },
      { warehouseLocation: searchPattern },
      { supplierName: searchPattern },
      { supplierContact: searchPattern },
      ...(productIds.length ? [{ product: { $in: productIds } }] : [])
    ];
  }

  if (query.lowStock) {
    filter.stockStatus = "low_stock";
  }

  return filter;
};

const buildInventorySort = (query: ListInventoryQuery): Record<string, SortOrder> => ({
  [query.sortBy]: query.sortOrder === "asc" ? 1 : -1
});

const getInventorySummary = async () => {
  const inventory = await InventoryModel.aggregate<{
    quantity: number;
    reservedQuantity: number;
    stockStatus: StockStatus;
    linkedProductCount: number;
  }>([
    {
      $lookup: {
        from: "products",
        localField: "product",
        foreignField: "_id",
        as: "linkedProduct"
      }
    },
    {
      $project: {
        quantity: 1,
        reservedQuantity: 1,
        stockStatus: 1,
        linkedProductCount: { $size: "$linkedProduct" }
      }
    }
  ]);

  return inventory.reduce(
    (summary, item) => {
      summary.total += 1;
      summary.totalQuantity += item.quantity;
      summary.totalReserved += item.reservedQuantity;
      summary.totalAvailable += availableQuantity(item.quantity, item.reservedQuantity);
      if (item.linkedProductCount === 0) summary.missingProducts += 1;
      if (item.stockStatus === "in_stock") summary.inStock += 1;
      if (item.stockStatus === "low_stock") summary.lowStock += 1;
      if (item.stockStatus === "out_of_stock") summary.outOfStock += 1;
      if (item.stockStatus === "discontinued") summary.discontinued += 1;
      return summary;
    },
    {
      total: 0,
      inStock: 0,
      lowStock: 0,
      outOfStock: 0,
      discontinued: 0,
      missingProducts: 0,
      totalQuantity: 0,
      totalReserved: 0,
      totalAvailable: 0
    }
  );
};

export const createInventory = async (input: CreateInventoryInput, userId: string) => {
  await ensureProductExists(input.product);
  await ensureUniqueInventory(input.product, input.variantId);

  const stockStatus = calculateStockStatus(input.quantity, input.reservedQuantity, input.lowStockThreshold);
  const inventory = await InventoryModel.create({
    ...input,
    stockStatus,
    lastStockUpdateAt: new Date(),
    createdBy: userId,
    updatedBy: userId
  });

  await createHistory({
    inventory,
    actionType: "create",
    quantityBefore: 0,
    quantityChanged: inventory.quantity,
    quantityAfter: inventory.quantity,
    reservedBefore: 0,
    reservedChanged: inventory.reservedQuantity,
    reservedAfter: inventory.reservedQuantity,
    reason: "inventory_created",
    performedBy: userId
  });
  await syncProductStock(inventory);

  return inventory.populate(populateProduct);
};

export const listInventory = async (query: ListInventoryQuery) => {
  const filter = await buildInventoryFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [inventory, total, summary] = await Promise.all([
    InventoryModel.find(filter).populate(populateProduct).sort(buildInventorySort(query)).skip(skip).limit(query.limit),
    InventoryModel.countDocuments(filter),
    getInventorySummary()
  ]);

  return {
    inventory,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
  };
};

export const listLowStockInventory = async (query: ListLowStockInventoryQuery) => {
  const filter: QueryFilter<Inventory> = { stockStatus: "low_stock", isActive: true };
  if (query.warehouseLocation) filter.warehouseLocation = new RegExp(escapeRegex(query.warehouseLocation), "i");
  if (query.supplierName) filter.supplierName = new RegExp(escapeRegex(query.supplierName), "i");

  const inventory = await InventoryModel.find(filter).populate(populateProduct).sort({ quantity: 1 }).limit(query.limit);
  return { inventory, count: inventory.length };
};

export const listOutOfStockInventory = async (query: ListLowStockInventoryQuery) => {
  const filter: QueryFilter<Inventory> = { stockStatus: "out_of_stock", isActive: true };
  if (query.warehouseLocation) filter.warehouseLocation = new RegExp(escapeRegex(query.warehouseLocation), "i");
  if (query.supplierName) filter.supplierName = new RegExp(escapeRegex(query.supplierName), "i");

  const inventory = await InventoryModel.find(filter).populate(populateProduct).sort({ quantity: 1 }).limit(query.limit);
  return { inventory, count: inventory.length };
};

export const getInventoryById = async (id: string) => {
  const inventory = await InventoryModel.findById(id).populate(populateProduct);
  if (!inventory) throw new ApiError(404, "Inventory record not found");
  return inventory;
};

export const getInventoryByProduct = async (productId: string) => {
  const inventory = await InventoryModel.findOne({ product: productId }).populate(populateProduct);
  if (!inventory) throw new ApiError(404, "Inventory record not found");
  return inventory;
};

export const updateInventory = async (id: string, input: UpdateInventoryInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  const before = { quantity: inventory.quantity, reservedQuantity: inventory.reservedQuantity };
  const nextThreshold = input.lowStockThreshold ?? inventory.lowStockThreshold;
  const stockStatus = calculateStockStatus(inventory.quantity, inventory.reservedQuantity, nextThreshold, inventory.stockStatus);

  inventory.set({
    ...input,
    stockStatus,
    updatedBy: userId
  });
  await inventory.save();
  await syncProductStock(inventory);

  const history = await createHistory({
    inventory,
    actionType: "update",
    quantityBefore: before.quantity,
    quantityChanged: 0,
    quantityAfter: inventory.quantity,
    reservedBefore: before.reservedQuantity,
    reservedChanged: 0,
    reservedAfter: inventory.reservedQuantity,
    reason: "inventory_updated",
    performedBy: userId
  });

  return { inventory: await inventory.populate(populateProduct), history };
};

export const adjustStock = async (id: string, input: AdjustStockInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  const quantityAfter = inventory.quantity + input.quantityChanged;

  if (quantityAfter < 0 || quantityAfter < inventory.reservedQuantity) {
    throw new ApiError(400, "Insufficient stock for this adjustment");
  }

  const actionType = input.quantityChanged < 0 && input.reason.toLowerCase().includes("damage") ? "damage" : "adjust";
  const before = { quantity: inventory.quantity, reservedQuantity: inventory.reservedQuantity };
  inventory.quantity = quantityAfter;
  inventory.stockStatus = calculateStockStatus(inventory.quantity, inventory.reservedQuantity, inventory.lowStockThreshold, inventory.stockStatus);
  inventory.set({
    lastStockUpdateAt: new Date(),
    updatedBy: userId
  });
  await inventory.save();
  await syncProductStock(inventory);

  const history = await createHistory({
    inventory,
    actionType,
    quantityBefore: before.quantity,
    quantityChanged: input.quantityChanged,
    quantityAfter: inventory.quantity,
    reservedBefore: before.reservedQuantity,
    reservedChanged: 0,
    reservedAfter: inventory.reservedQuantity,
    reason: input.reason,
    note: input.note,
    source: input.source,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    performedBy: userId
  });

  return { inventory: await inventory.populate(populateProduct), history };
};

export const restockInventory = async (id: string, input: RestockInventoryInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  const before = { quantity: inventory.quantity, reservedQuantity: inventory.reservedQuantity };
  inventory.quantity += input.quantity;
  inventory.stockStatus = calculateStockStatus(inventory.quantity, inventory.reservedQuantity, inventory.lowStockThreshold, inventory.stockStatus);
  inventory.set({
    lastRestockedAt: new Date(),
    lastStockUpdateAt: new Date(),
    updatedBy: userId
  });
  await inventory.save();
  await syncProductStock(inventory);

  const history = await createHistory({
    inventory,
    actionType: "restock",
    quantityBefore: before.quantity,
    quantityChanged: input.quantity,
    quantityAfter: inventory.quantity,
    reservedBefore: before.reservedQuantity,
    reservedChanged: 0,
    reservedAfter: inventory.reservedQuantity,
    reason: input.reason,
    note: input.note,
    source: input.source,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    performedBy: userId
  });
  return { inventory: await inventory.populate(populateProduct), history };
};

export const reserveStock = async (id: string, input: RestockInventoryInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  if (availableQuantity(inventory.quantity, inventory.reservedQuantity) < input.quantity) {
    throw new ApiError(400, "Insufficient available stock");
  }

  const before = { quantity: inventory.quantity, reservedQuantity: inventory.reservedQuantity };
  inventory.reservedQuantity += input.quantity;
  inventory.stockStatus = calculateStockStatus(inventory.quantity, inventory.reservedQuantity, inventory.lowStockThreshold, inventory.stockStatus);
  inventory.set({
    lastStockUpdateAt: new Date(),
    updatedBy: userId
  });
  await inventory.save();
  await syncProductStock(inventory);

  const history = await createHistory({
    inventory,
    actionType: "reserve",
    quantityBefore: before.quantity,
    quantityChanged: 0,
    quantityAfter: inventory.quantity,
    reservedBefore: before.reservedQuantity,
    reservedChanged: input.quantity,
    reservedAfter: inventory.reservedQuantity,
    reason: input.reason,
    note: input.note,
    source: input.source,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    performedBy: userId
  });
  return { inventory: await inventory.populate(populateProduct), history };
};

export const releaseReservedStock = async (id: string, input: RestockInventoryInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  if (inventory.reservedQuantity < input.quantity) {
    throw new ApiError(400, "Release quantity cannot exceed reserved stock");
  }

  const before = { quantity: inventory.quantity, reservedQuantity: inventory.reservedQuantity };
  inventory.reservedQuantity -= input.quantity;
  inventory.stockStatus = calculateStockStatus(inventory.quantity, inventory.reservedQuantity, inventory.lowStockThreshold, inventory.stockStatus);
  inventory.set({
    lastStockUpdateAt: new Date(),
    updatedBy: userId
  });
  await inventory.save();
  await syncProductStock(inventory);

  const history = await createHistory({
    inventory,
    actionType: "release",
    quantityBefore: before.quantity,
    quantityChanged: 0,
    quantityAfter: inventory.quantity,
    reservedBefore: before.reservedQuantity,
    reservedChanged: -input.quantity,
    reservedAfter: inventory.reservedQuantity,
    reason: input.reason,
    note: input.note,
    source: input.source,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    performedBy: userId
  });
  return { inventory: await inventory.populate(populateProduct), history };
};

export const updateInventoryStatus = async (id: string, input: UpdateInventoryStatusInput, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  const beforeStatus = inventory.stockStatus;
  inventory.stockStatus =
    input.stockStatus === "discontinued"
      ? "discontinued"
      : calculateStockStatus(inventory.quantity, inventory.reservedQuantity, inventory.lowStockThreshold);
  inventory.set({ updatedBy: userId });
  await inventory.save();
  await syncProductStock(inventory);
  const history = await createHistory({
    inventory,
    actionType: "status_change",
    quantityBefore: inventory.quantity,
    quantityChanged: 0,
    quantityAfter: inventory.quantity,
    reservedBefore: inventory.reservedQuantity,
    reservedChanged: 0,
    reservedAfter: inventory.reservedQuantity,
    reason: `status_changed_from_${beforeStatus}_to_${inventory.stockStatus}`,
    note: input.note,
    performedBy: userId
  });
  return { inventory: await inventory.populate(populateProduct), history };
};

export const listInventoryHistory = async (inventoryId: string, query: InventoryHistoryQuery) => {
  await getInventoryOrThrow(inventoryId);
  const filter: QueryFilter<typeof InventoryHistoryModel> = { inventory: inventoryId };
  if (query.actionType) filter.actionType = query.actionType;
  if (query.source) filter.source = query.source;
  if (query.dateFrom || query.dateTo) {
    filter.createdAt = {
      ...(query.dateFrom ? { $gte: query.dateFrom } : {}),
      ...(query.dateTo ? { $lte: query.dateTo } : {})
    };
  }
  const skip = (query.page - 1) * query.limit;
  const [history, total] = await Promise.all([
    InventoryHistoryModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    InventoryHistoryModel.countDocuments(filter)
  ]);
  return {
    history,
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }
  };
};

export const deleteInventory = async (id: string, query: DeleteInventoryQuery, userId: string) => {
  const inventory = await getInventoryOrThrow(id);
  if (!query.force && (inventory.quantity > 0 || inventory.reservedQuantity > 0)) {
    throw new ApiError(400, "Inventory with stock cannot be deleted. Use force=true to delete.");
  }
  await createHistory({
    inventory,
    actionType: "delete",
    quantityBefore: inventory.quantity,
    quantityChanged: -inventory.quantity,
    quantityAfter: 0,
    reservedBefore: inventory.reservedQuantity,
    reservedChanged: -inventory.reservedQuantity,
    reservedAfter: 0,
    reason: "inventory_deleted",
    performedBy: userId
  });
  await InventoryModel.findByIdAndDelete(id);
};
