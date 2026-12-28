import type { PickedProduct } from "../components/ProductPicker";

export type SetProduct = PickedProduct & { stock: number; /** The price of its cheapest size. */ lowest: number };

export type Offer = {
  _id: string;
  kind: "set";
  name: string;
  products: SetProduct[];
  /** Products of this set that were deleted. */
  missing: number;
  /** One of the two is there: so many percent off, or a price for the whole set. */
  percent: number | null;
  price: number | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  status: "running" | "scheduled" | "ended" | "off";
  apart: number;
  together: number;
};
