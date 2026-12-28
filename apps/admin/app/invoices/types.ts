import type { DiscountLine } from "@shoppilot/shared";

export type InvoiceStatus = "draft" | "issued" | "sent" | "paid" | "partially_paid" | "overdue" | "cancelled" | "refunded" | "void";

export type InvoicePaymentStatus = "unpaid" | "pending" | "paid" | "partially_paid" | "refunded" | "failed" | "cancelled";

export type InvoiceAddress = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
};

export type InvoiceItem = {
  productId?: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  snapshot?: Record<string, unknown>;
};

export type Invoice = {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string | null;
  orderId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  billingAddress: InvoiceAddress;
  shippingAddress: InvoiceAddress | null;
  items: InvoiceItem[];
  subtotal: number;
  discountAmount: number;
  /** The reasons for the discount, as on the order. */
  discountLines?: DiscountLine[];
  shippingFee: number;
  taxAmount: number;
  serviceFee: number;
  totalFees: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
  currency: string;
  taxBreakdown: unknown[];
  shippingSnapshot: Record<string, unknown>;
  paymentStatus: InvoicePaymentStatus;
  paymentMethod: string | null;
  paymentReference: string;
  paidAt: string | null;
  invoiceStatus: InvoiceStatus;
  cancelledAt: string | null;
  cancellationReason: string;
  notes: string;
  termsAndConditions: string;
  internalNotes: string;
  createdAt: string;
};

export type InvoiceFolder = "unpaid" | "paid" | "cancelled";

export type InvoiceListResponse = {
  invoices: Invoice[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  folders: Record<InvoiceFolder, number>;
};

/** What every address for one invoice answers. */
export type InvoiceDetailResponse = { invoice: Invoice };
