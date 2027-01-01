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

/** The states of the shop's country, where it has them: in America each has a tax of its own. */
export type TaxRegion = { label: string; choices: Array<[kept: string, shown: string]> };

export type TaxListResponse = {
  rules: TaxRule[];
  region?: TaxRegion | null;
  pagination: { total: number };
};

export type TaxSettings = { country?: string; taxEnabled?: boolean; cashOnDeliveryEnabled?: boolean; currencySymbol: string };

export type TaxQuote = {
  subtotal: number;
  deliveryFee: number;
  lines: Array<{ label: string; amount: number; included: boolean }>;
  waiting?: string[];
  total: number;
};
