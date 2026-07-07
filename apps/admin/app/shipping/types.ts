export type ShippingZone = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  country: string;
  province: string;
  cities: string[];
  postalCodes: string[];
  baseShippingFee: number;
  freeShippingThreshold: number;
  expressShippingFee: number;
  estimatedDeliveryDays: string;
  minDeliveryDays: number;
  maxDeliveryDays: number;
  supportsCOD: boolean;
  supportsOnlinePayment: boolean;
  supportsExpressDelivery: boolean;
  expressDeliveryDays: number;
  minOrderAmount: number;
  maxOrderAmount: number | null;
  isActive: boolean;
  sortOrder: number;
  courierPartner: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type ShippingSummary = {
  total: number;
  active: number;
  inactive: number;
  codSupported: number;
  expressSupported: number;
};

export type ShippingZoneListResponse = {
  zones: ShippingZone[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: ShippingSummary;
};

export type ShippingZoneDetailResponse = {
  zone: ShippingZone;
};

export type ShippingAvailabilityResponse = {
  available: boolean;
  zone: ShippingZone | null;
  supportsCOD?: boolean;
  supportsOnlinePayment?: boolean;
  supportsExpressDelivery?: boolean;
  estimatedDeliveryDays?: string;
};

export type ShippingCalculationResponse = {
  zone: ShippingZone;
  subtotal: number;
  shippingFee: number;
  isFreeShipping: boolean;
  freeShippingThreshold: number;
  remainingForFreeShipping: number;
  paymentMethod: "cod" | "online";
  deliveryType: "standard" | "express";
  estimatedDeliveryDays: string;
  minDeliveryDays: number;
  maxDeliveryDays: number;
  expressDeliveryDays?: number;
};
