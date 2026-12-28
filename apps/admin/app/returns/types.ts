export type ReturnRequestStatus = "pending" | "under_review" | "approved" | "rejected" | "item_received" | "refund_processing" | "refunded" | "completed" | "cancelled" | "closed";

export type ReturnRefundStatus = "not_required" | "pending" | "approved" | "processing" | "refunded" | "partially_refunded" | "failed" | "rejected" | "cancelled";

export type ReturnItemStatus = "not_required" | "pending" | "awaiting_item" | "item_received" | "inspected" | "restocked" | "rejected" | "completed";

export type ReturnRequestItem = {
  productId?: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  total: number;
  requestedRefundAmount: number;
  snapshot?: { image?: string };
};

export type ReturnRequest = {
  _id: string;
  requestNumber: string;
  orderId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  requestType: string;
  reason: string;
  reasonDetails: string;
  items: ReturnRequestItem[];
  requestedRefundAmount: number;
  approvedRefundAmount: number;
  refundedAmount: number;
  currency: string;
  requestStatus: ReturnRequestStatus;
  refundStatus: ReturnRefundStatus;
  returnStatus: ReturnItemStatus;
  rejectionReason: string;
  /** When the items went back on sale. */
  restockedAt?: string | null;
  refundMethod: string | null;
  refundReference: string;
  /** The gift card that has the money, when it went back as credit. */
  creditCard?: string | null;
  refundProcessedAt: string | null;
  attachments: Array<{ url: string; fileName: string }>;
  customerNotes: string;
  adminNotes: string;
  createdAt: string;
};

export type ReturnFolder = "open" | "waiting" | "finished";

export type ReturnRequestListResponse = {
  requests: ReturnRequest[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  folders: Record<ReturnFolder, number>;
};

/** What every address for one request answers. */
export type ReturnRequestResponse = { request: ReturnRequest };
