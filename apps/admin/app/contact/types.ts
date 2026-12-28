export type ContactMessageType =
  | "contact"
  | "support"
  | "complaint"
  | "inquiry"
  | "bulk_order"
  | "return_request"
  | "refund_request"
  | "order_issue"
  | "product_question"
  | "other";

export type ContactMessageCategory = "general" | "orders" | "shipping" | "returns" | "refunds" | "payments" | "products" | "technical" | "partnership" | "other";

export type ContactMessageStatus = "new" | "read" | "in_progress" | "replied" | "resolved" | "closed" | "spam";

/** Still to answer, answered, or spam. */
export type MessageFolder = "open" | "answered" | "spam";

export type ContactMessagePriority = "low" | "normal" | "high" | "urgent";

export type ContactMessageSource = "website_contact_form" | "product_page" | "order_page" | "checkout_page" | "footer" | "admin" | "other";

export type ContactUserRef =
  | string
  | {
      _id: string;
      name?: string;
      email?: string;
      role?: string;
    }
  | null;

export type ContactOrderRef =
  | string
  | {
      _id: string;
      customerName?: string;
      customerEmail?: string;
      totalAmount?: number;
      status?: string;
      createdAt?: string;
    }
  | null;

export type ContactProductRef =
  | string
  | {
      _id: string;
      name?: string;
      slug?: string;
      images?: string[];
      price?: number;
      discountPrice?: number;
    }
  | null;

export type ContactMessage = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  userId: ContactUserRef;
  subject: string;
  message: string;
  type: ContactMessageType;
  category: ContactMessageCategory;
  status: ContactMessageStatus;
  priority: ContactMessagePriority;
  isRead: boolean;
  readAt: string | null;
  resolvedAt: string | null;
  assignedTo: ContactUserRef;
  adminNotes: string;
  responseMessage: string;
  respondedAt: string | null;
  respondedBy: ContactUserRef;
  orderId: ContactOrderRef;
  productId: ContactProductRef;
  ipAddress: string;
  userAgent: string;
  source: ContactMessageSource;
  createdAt: string;
  updatedAt: string;
};

export type ContactMessagesSummary = {
  total: number;
  new: number;
  read: number;
  inProgress: number;
  resolved: number;
  urgent: number;
  unread: number;
  open: number;
  answered: number;
  spam: number;
};

export type ContactMessageListResponse = {
  messages: ContactMessage[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: ContactMessagesSummary;
};

export type ContactMessageDetailResponse = {
  message: ContactMessage;
};
