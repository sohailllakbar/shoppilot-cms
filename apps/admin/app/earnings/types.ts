export type ProductEarnings = { product: string; name: string; image: string; pieces: number; money: number; cost: number; left: number; isCostMissing: boolean };
export type Expense = { _id: string; label: string; amount: number; month: string; isMonthly: boolean; lastMonth: string };
export type ParcelCosts = { parcel: number | null; back: number | null };

export type MonthEarnings = {
  /** "2026-12" */
  month: string;
  /** This month is not over yet. */
  isRunning: boolean;
  firstMonth: string;
  sales: number;
  refunded: number;
  fromProducts: number;
  fromDelivery: number;
  taxes: number;
  goods: number;
  parcels: number;
  cameBack: number;
  /** Paid with gift cards that the shop gave away. */
  presents: number;
  other: number;
  profit: number;
  /** Nobody forgot to write a cost down. */
  isComplete: boolean;
  count: { arrived: number; parcels: number; cameBack: number; withoutParcelCost: number };
  products: ProductEarnings[];
  onTheWay: { count: number; worth: number };
  before: { month: string; sales: number; profit: number; isComplete: boolean };
  expenses: Expense[];
  parcelCosts: ParcelCosts;
};

export type OrderEarnings = {
  state: "expected" | "arrived" | "cameBack" | "cancelled";
  sales: number;
  taxes: number;
  goods: number;
  parcel: number;
  isParcelMissing: boolean;
  /** Paid with gift cards that the shop gave away. */
  presents: number;
  left: number;
  missing: string[];
  hasParcel: boolean;
  parcelPaid: number | null;
};

export type CostSize = { variantId: string; title: string; price: number; cost: number | null };
export type CostProduct = { _id: string; name: string; image: string; isActive: boolean; price: number; cost: number | null; sizes: CostSize[] };
export type CostList = { products: CostProduct[]; counts: { all: number; missing: number }; pagination: { page: number; totalPages: number; total: number } };
export type SavedCosts = { saved: number; changed: Array<{ product: string; variantId: string; from: number; to: number }> };
