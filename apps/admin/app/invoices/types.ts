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
  invoicePrefix: string;
  invoiceDate: string;
  dueDate: string | null;
  orderId: string | null;
  customerId: string | null;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  billingAddress: InvoiceAddress;
  shippingAddress: InvoiceAddress | null;
  items: InvoiceItem[];
  subtotal: number;
  discountAmount: number;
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
  isCancelled: boolean;
  cancelledAt: string | null;
  cancellationReason: string;
  notes: string;
  termsAndConditions: string;
  internalNotes: string;
  pdfUrl: string;
  pdfPublicId: string;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceHistory = {
  _id: string;
  actionType: string;
  statusBefore: string;
  statusAfter: string;
  paymentStatusBefore: string;
  paymentStatusAfter: string;
  amountPaidBefore: number;
  amountPaidAfter: number;
  amountDueBefore: number;
  amountDueAfter: number;
  reason: string;
  note: string;
  createdAt: string;
};

export type InvoiceListResponse = {
  invoices: Invoice[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total: number;
    draft: number;
    issued: number;
    paid: number;
    unpaid: number;
    cancelled: number;
    totalAmount: number;
    totalPaid: number;
    totalDue: number;
  };
};

export type InvoiceSummaryResponse = {
  summary: {
    totalInvoices: number;
    draftInvoices: number;
    issuedInvoices: number;
    paidInvoices: number;
    unpaidInvoices: number;
    cancelledInvoices: number;
    totalAmount: number;
    totalPaid: number;
    totalDue: number;
  };
  recentInvoices: Invoice[];
};

export type InvoiceDetailResponse = {
  invoice: Invoice;
};

export type InvoiceActionResponse = {
  invoice: Invoice;
  history: InvoiceHistory;
};
