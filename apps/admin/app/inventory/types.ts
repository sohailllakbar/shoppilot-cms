export type Show = "all" | "low" | "out";

/** One product on the shelf. Every size or colour that is for sale is a line. */
export type ShelfProduct = { _id: string; name: string; sku: string; image: string; isActive: boolean; lines: Array<{ variantId: string; label: string; stock: number }> };

export type Shelf = {
  /** What this list was asked for. While the next one loads, the last one is still shown. */
  show: Show;
  search: string;
  products: ShelfProduct[];
  counts: Record<Show, number>;
  lowStockFrom: number;
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type StockChanges = { recordId: string | null; changes: Array<{ _id: string; at: string; who: string; label: string; before: number; after: number }> };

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
