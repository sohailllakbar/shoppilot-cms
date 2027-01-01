export type TaxRule = {
  _id: string;
  name: string;
  label: string;
  calculationType: "percentage" | "fixed";
  priceMode: "exclusive" | "inclusive";
  rate: number;
  fixedAmount: number;
  /** In small letters. */
  country?: string;
  province: string;
  city: string;
  appliesTo: string;
  paymentMethods: string[];
  minOrderAmount: number;
  maxOrderAmount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  notes: string;
};

export type TaxListResponse = {
  rules: TaxRule[];
  pagination: { total: number };
};

export type TaxSettings = { country?: string; taxEnabled?: boolean; currencySymbol: string };

export type TaxQuote = {
  subtotal: number;
  deliveryFee: number;
  lines: Array<{ label: string; amount: number; included: boolean }>;
  total: number;
};
