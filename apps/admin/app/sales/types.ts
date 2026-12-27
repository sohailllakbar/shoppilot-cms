export type SaleScope = "all" | "category" | "collection";

export type Sale = {
  _id: string;
  name: string;
  percent: number;
  scope: SaleScope;
  target: string | null;
  /** Empty when the sale is on everything, or its category or collection was deleted. */
  targetName: string;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  status: "running" | "scheduled" | "ended" | "off";
  productCount: number;
};

export type SalePreview = {
  productCount: number;
  cheaperAlready: number;
  examples: Array<{ id: string; name: string; image: string; price: number; salePrice: number }>;
};
