export type ShippingZone = {
  _id: string;
  name: string;
  cities: string[];
  /** Other countries. Empty for cities at home. */
  countries?: string[];
  baseShippingFee: number;
  freeShippingThreshold: number;
  estimatedDeliveryDays: string;
  minDeliveryDays: number;
  maxDeliveryDays: number;
  supportsCOD: boolean;
  minOrderAmount: number;
  maxOrderAmount: number | null;
  isActive: boolean;
  notes: string;
};

export type ShippingZoneListResponse = {
  zones: ShippingZone[];
  pagination: { total: number };
  /** The other countries that can be chosen. */
  countries?: string[];
};

export type DeliveryQuote = {
  fee: number;
  zoneName: string | null;
  freeFrom: number;
  cashOnDelivery: boolean;
  estimatedDays: string;
  problem: string;
};

export type DeliverySettings = {
  country?: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  currencySymbol: string;
  cashOnDeliveryEnabled: boolean;
  bankTransferEnabled: boolean;
  bankTransferDetails?: string;
};
