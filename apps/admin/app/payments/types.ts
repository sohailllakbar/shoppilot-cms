export type PaymentStatus = "pending" | "authorized" | "paid" | "verified" | "failed" | "cancelled" | "refunded" | "partially_refunded";

export type PaymentTransaction = {
  _id: string;
  transactionNumber: string;
  transactionDate: string;
  orderId: string | null;
  invoiceId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  gatewayTransactionId: string;
  refundedAmount: number;
  refundReference: string;
  refundedAt: string | null;
  failureReason: string;
  notes: string;
  internalNotes: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type PaymentFolder = "check" | "received" | "returned" | "failed";

export type PaymentListResponse = {
  payments: PaymentTransaction[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  folders: Record<PaymentFolder, number>;
};

/** What every address for one payment answers. */
export type PaymentResponse = { payment: PaymentTransaction };
