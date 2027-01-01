import type { DiscountLine, OrderCredit, SaysPaid } from "@shoppilot/shared";

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";

export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

/** "cash" is money over the counter. "store_credit": gift cards paid for all of it. */
export type PaymentMethod = "cash_on_delivery" | "bank_transfer" | "card" | "cash" | "store_credit";

/** Where an order came from. */
export type OrderSource = "storefront" | "whatsapp" | "phone" | "social" | "counter" | "test";

/** Why a parcel came back. */
export type ComeBackReason = "refused" | "nobody" | "address" | "other";

/** What the customer needs to follow the parcel. */
export type Tracking = { courier?: string; number?: string; url?: string };

export type OrderItem = {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  /** What the shopper picked, such as size and colour. Empty on products with nothing to choose. */
  selectedOptions?: Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>;
  sku?: string;
};

export type Order = {
  _id: string;
  /** The second language of the shop, when the shopper used it. */
  shopperLanguage?: string;
  customerName: string;
  /** Empty when nobody asked for one, on an order somebody in the shop wrote down. */
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  /** Missing on older orders. There it is only in the address. */
  city?: string;
  /** Only in countries that have them, and as a part of `shippingAddress` too. */
  region?: string;
  postcode?: string;
  country?: string;
  source?: OrderSource;
  /** Who wrote it down, when it did not come from the store. */
  takenBy?: { name: string } | null;
  /** Under which address the customer list has somebody without an email. */
  person?: string;
  /** What the shopper wrote for the courier. Missing on older orders. */
  deliveryNote?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string;
  /** Why it is cheaper: a set, a code. Missing on older orders. */
  discountLines?: DiscountLine[];
  /** Money received so far, with what gift cards paid. Before the rest is paid, it is a part in advance. */
  paidSoFar?: number;
  /** What moved between gift cards and this order. */
  credits?: Array<OrderCredit & { why: "paid" | "cancelled" | "returned" }>;
  /** A part the shop has asked for before it sends the parcel. */
  askedInAdvance?: number;
  /** What the customer says about a transfer, until somebody has looked. */
  saysPaid?: SaysPaid & { at: string };
  /** The parcel came back. The order is cancelled then too. */
  cameBack?: { at: string; reason: ComeBackReason; isSellable: boolean } | null;
  /** How many parcels of the same person came back before. Only for orders that are not sent yet. */
  cameBackBefore?: number;
  /** Given back so far, after a return or a refund. */
  refundedAmount?: number;
  isGuest?: boolean;
  tracking?: Tracking;
  /** When it took each step. Older orders have none. */
  statusHistory?: Array<{ status: OrderStatus; at: string }>;
  /** Wrap it, and what to write on the card. */
  gift?: { isWrapped: boolean; message: string; price: number } | null;
  taxLines?: Array<{ label: string; amount: number; included: boolean }>;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type OrderListResponse = {
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type OrderDetailResponse = {
  order: Order;
};

export type OrderSummaryResponse = {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  unpaidOrders: number;
  /** Not paid and not cancelled: money the shop can still collect. */
  outstandingOrders: number;
  /** Customers who say that they have sent money. */
  paymentsToCheck?: number;
  outstandingValue: number;
  deliveredUnpaidOrders: number;
  deliveredUnpaidValue: number;
  paidOrders: number;
  failedPayments: number;
  refundedPayments: number;
  totalOrderValue: number;
  deliveredRevenue: number;
  openOrderValue: number;
  statusBreakdown: Array<{ status: string; count: number; value: number }>;
  paymentBreakdown: Array<{ paymentStatus: string; count: number; value: number }>;
};
