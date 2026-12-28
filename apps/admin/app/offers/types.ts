import type { PickedProduct } from "../components/ProductPicker";

export type OfferKind = "set" | "more" | "gift" | "first";
export type OfferScope = "all" | "category" | "products";

export type OfferProduct = PickedProduct & { stock: number; /** The price of its cheapest size. */ lowest: number; /** It has sizes or colours, so it cannot be a gift. */ needsChoice?: boolean };

/** Every kind uses only a few of these; the others are empty. */
export type OfferTerms = {
  percent: number | null;
  /** The price of a whole set. */
  price: number | null;
  /** From here the gift is free, or how much comes off a first order. */
  amount: number | null;
  buy: number | null;
  free: number | null;
  scope: OfferScope;
  category: string | null;
};

export type Offer = OfferTerms & {
  _id: string;
  kind: OfferKind;
  name: string;
  products: OfferProduct[];
  /** Products of this offer that were deleted. */
  missing: number;
  /** Empty when the category was deleted. */
  categoryName: string;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  status: "running" | "scheduled" | "ended" | "off";
  /** Only for a set. */
  apart?: number;
  together?: number;
};

export type OfferPayload = Partial<OfferTerms> & { kind: OfferKind; name: string; products?: string[]; startDate: string | null; endDate: string | null };
