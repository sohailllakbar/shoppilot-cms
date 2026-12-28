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

/** What only the owner knows about a piece: where it comes from and where it lies. */
export type InventoryRecord = {
  _id: string;
  /** Without a product when that was deleted. */
  product: { _id: string; name?: string; price?: number } | string | null;
  warehouseLocation: string;
  supplierName: string;
  supplierContact: string;
  costPrice: number;
};

export type InventoryDetailResponse = { inventory: InventoryRecord };
