export type PaymentStatus = "pending" | "authorized" | "paid" | "verified" | "failed" | "cancelled" | "refunded" | "partially_refunded";

export type PaymentTransaction = {
  _id: string;
  transactionNumber: string;
  transactionPrefix: string;
  transactionDate: string;
  orderId: string | null;
  invoiceId: string | null;
  customerId: string | null;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentProvider: string;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  gatewayTransactionId: string;
  refundedAmount: number;
  refundReference: string;
  refundedAt: string | null;
  refundedBy: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  failureReason: string;
  failedAt: string | null;
  notes: string;
  internalNotes: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type PaymentHistory = {
  _id: string;
  actionType: string;
  statusBefore: string;
  statusAfter: string;
  amountBefore: number;
  amountAfter: number;
  refundedAmountBefore: number;
  refundedAmountAfter: number;
  reason: string;
  note: string;
  createdAt: string;
};

export type PaymentListResponse = {
  payments: PaymentTransaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total: number;
    pending: number;
    paid: number;
    failed: number;
    refunded: number;
    totalAmount: number;
    totalRefunded: number;
  };
};

export type PaymentSummaryResponse = {
  summary: {
    totalPayments: number;
    pendingPayments: number;
    paidPayments: number;
    failedPayments: number;
    refundedPayments: number;
    totalAmount: number;
    totalRefunded: number;
  };
  recentPayments: PaymentTransaction[];
};

export type PaymentDetailResponse = {
  payment: PaymentTransaction;
};

export type PaymentActionResponse = {
  payment: PaymentTransaction;
  history: PaymentHistory;
};
