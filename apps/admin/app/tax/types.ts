export type TaxRuleType = "tax" | "vat" | "gst" | "sales_tax" | "service_fee" | "platform_fee" | "processing_fee" | "environmental_fee" | "other_fee";
export type TaxValueType = "percentage" | "fixed";
export type TaxFeeType = "tax" | "fee";
export type TaxPriceMode = "exclusive" | "inclusive";
export type TaxAppliesTo = "order" | "shipping" | "products" | "specific_products" | "categories" | "payment_method" | "customer_type";
export type TaxCustomerType = "guest" | "registered" | "wholesale" | "business" | "tax_exempt" | "other";
export type TaxPaymentMethod = "cod" | "online" | "card" | "bank_transfer" | "wallet" | "other";
export type TaxShippingMethod = "standard" | "express" | "pickup" | "other";

export type TaxRule = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  ruleType: TaxRuleType;
  taxType: TaxValueType;
  feeType: TaxFeeType;
  rate: number;
  fixedAmount: number;
  calculationType: TaxValueType;
  priceMode: TaxPriceMode;
  country: string;
  province: string;
  city: string;
  postalCodes: string[];
  appliesTo: TaxAppliesTo;
  productCategories: string[];
  productIds: string[];
  customerTypes: TaxCustomerType[];
  paymentMethods: TaxPaymentMethod[];
  shippingMethods: TaxShippingMethod[];
  minOrderAmount: number;
  maxOrderAmount: number | null;
  isCompound: boolean;
  compoundOn: string[];
  priority: number;
  isDefault: boolean;
  startsAt: string | null;
  endsAt: string | null;
  label: string;
  displayOnInvoice: boolean;
  displayOnCheckout: boolean;
  isActive: boolean;
  sortOrder: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type TaxRulesSummary = {
  total: number;
  active: number;
  inactive: number;
  taxRules: number;
  feeRules: number;
  defaultRules: number;
};

export type TaxListResponse = {
  rules: TaxRule[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: TaxRulesSummary;
};

export type TaxRuleDetailResponse = {
  rule: TaxRule;
};

export type TaxSummaryResponse = {
  summary: {
    totalRules: number;
    activeRules: number;
    inactiveRules: number;
    taxRules: number;
    feeRules: number;
    defaultRules: number;
  };
  recentLogs: Array<{
    _id: string;
    subtotal: number;
    shippingFee: number;
    discountAmount: number;
    totalTax: number;
    totalFees: number;
    grandTotal: number;
    currency: string;
    createdAt: string;
  }>;
};

export type TaxCalculationResponse = {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  taxableAmount: number;
  totalTax: number;
  totalFees: number;
  grandTotal: number;
  currency: string;
  appliedRules: TaxRule[];
  breakdown: Array<{
    ruleId: string;
    name: string;
    label: string;
    ruleType: TaxRuleType;
    feeType: TaxFeeType;
    calculationType: TaxValueType;
    priceMode: TaxPriceMode;
    rate: number;
    fixedAmount: number;
    baseAmount: number;
    amount: number;
  }>;
};
