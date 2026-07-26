export type StockStatus = "in_stock" | "low_stock" | "out_of_stock" | "discontinued";

export type InventoryProduct = {
  _id: string;
  name?: string;
  slug?: string;
  images?: string[];
  price?: number;
  category?: string;
  stock?: number;
  sku?: string;
};

export type InventoryRecord = {
  _id: string;
  product: string | InventoryProduct;
  sku: string;
  variantId: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity?: number;
  lowStockThreshold: number;
  stockStatus: StockStatus;
  isActive: boolean;
  warehouseLocation: string;
  supplierName: string;
  supplierContact: string;
  costPrice: number;
  lastRestockedAt: string | null;
  lastStockUpdateAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InventoryHistory = {
  _id: string;
  actionType: string;
  quantityBefore: number;
  quantityChanged: number;
  quantityAfter: number;
  reservedBefore: number;
  reservedChanged: number;
  reservedAfter: number;
  reason: string;
  note: string;
  source: string;
  referenceType: string;
  createdAt: string;
};

export type InventoryListResponse = {
  inventory: InventoryRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
    discontinued: number;
    missingProducts?: number;
    totalQuantity: number;
    totalReserved: number;
    totalAvailable: number;
  };
};

export type InventoryDetailResponse = {
  inventory: InventoryRecord;
};

export type InventoryActionResponse = {
  inventory: InventoryRecord;
  history: InventoryHistory;
};

export type InventoryHistoryResponse = {
  history: InventoryHistory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
