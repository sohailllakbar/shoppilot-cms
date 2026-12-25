export type ReturnRequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "item_received"
  | "refund_processing"
  | "refunded"
  | "completed"
  | "cancelled"
  | "closed";

export type ReturnRefundStatus = "not_required" | "pending" | "approved" | "processing" | "refunded" | "partially_refunded" | "failed" | "rejected" | "cancelled";

export type ReturnItemStatus = "not_required" | "pending" | "awaiting_item" | "item_received" | "inspected" | "restocked" | "rejected" | "completed";

export type ReturnRequestItem = {
  productId?: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  total: number;
  reason: string;
  condition: string;
  requestedRefundAmount: number;
  approvedRefundAmount: number;
  snapshot?: Record<string, unknown>;
};

export type ReturnAttachment = {
  url: string;
  publicId: string;
  fileType: string;
  fileName: string;
};

export type ReturnRequest = {
  _id: string;
  requestNumber: string;
  requestPrefix: string;
  requestDate: string;
  orderId: string | null;
  invoiceId: string | null;
  customerId: string | null;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  requestType: string;
  reason: string;
  reasonDetails: string;
  items: ReturnRequestItem[];
  orderTotal: number;
  requestedRefundAmount: number;
  approvedRefundAmount: number;
  refundedAmount: number;
  currency: string;
  requestStatus: ReturnRequestStatus;
  refundStatus: ReturnRefundStatus;
  returnStatus: ReturnItemStatus;
  rejectionReason: string;
  itemReceived: boolean;
  itemReceivedAt: string | null;
  itemCondition: string;
  restockAllowed: boolean;
  /** When the items went back on sale. */
  restockedAt?: string | null;
  refundMethod: string | null;
  refundReference: string;
  refundProcessedAt: string | null;
  attachments: ReturnAttachment[];
  customerNotes: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
};

export type ReturnRequestHistory = {
  _id: string;
  actionType: string;
  statusBefore: string;
  statusAfter: string;
  refundStatusBefore: string;
  refundStatusAfter: string;
  returnStatusBefore: string;
  returnStatusAfter: string;
  approvedRefundAmountBefore: number;
  approvedRefundAmountAfter: number;
  refundedAmountBefore: number;
  refundedAmountAfter: number;
  reason: string;
  note: string;
  createdAt: string;
};

export type ReturnRequestListResponse = {
  requests: ReturnRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total: number;
    pending: number;
    underReview: number;
    approved: number;
    rejected: number;
    refunded: number;
    completed: number;
    cancelled: number;
    totalRequestedAmount: number;
    totalApprovedAmount: number;
    totalRefundedAmount: number;
  };
};

export type ReturnRequestSummaryResponse = {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    underReviewRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    refundedRequests: number;
    completedRequests: number;
    cancelledRequests: number;
    totalRequestedAmount: number;
    totalApprovedAmount: number;
    totalRefundedAmount: number;
  };
  recentRequests: ReturnRequest[];
};

export type ReturnRequestDetailResponse = {
  request: ReturnRequest;
};

export type ReturnRequestActionResponse = {
  request: ReturnRequest;
  history: ReturnRequestHistory;
};
