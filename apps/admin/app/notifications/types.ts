/** What the bell at the top reads. */
export const bellPath = "/api/notifications/my?limit=8";

export type NotificationType = "info" | "success" | "warning" | "error" | "system";
export type NotificationCategory = "order" | "payment" | "product" | "stock" | "review" | "contact" | "newsletter" | "coupon" | "banner" | "page" | "settings" | "user" | "system" | "other";
export type NotificationPriority = "low" | "normal" | "high" | "urgent";
export type NotificationRecipientType = "all_admins" | "role_based" | "specific_user";
export type NotificationEntityType = "order" | "product" | "review" | "contact_message" | "newsletter_subscriber" | "coupon" | "banner" | "page" | "user" | "category" | "system" | "other";

export type NotificationUserRef =
  | string
  | {
      _id: string;
      name?: string;
      email?: string;
      role?: string;
    }
  | null;

export type AdminNotification = {
  _id: string;
  title: string;
  message: string;
  type: NotificationType;
  category: NotificationCategory;
  isRead: boolean;
  readAt: string | null;
  priority: NotificationPriority;
  recipientType: NotificationRecipientType;
  recipient: NotificationUserRef;
  roles: string[];
  actionUrl: string;
  actionLabel: string;
  entityType: NotificationEntityType | null;
  entityId: string | null;
  metadata: Record<string, unknown>;
  expiresAt: string | null;
  createdBy: NotificationUserRef;
  updatedBy: NotificationUserRef;
  createdAt: string;
  updatedAt: string;
};

export type NotificationSummary = {
  total: number;
  unread: number;
  read: number;
  urgent: number;
  high: number;
};

export type NotificationListResponse = {
  notifications: AdminNotification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: NotificationSummary;
};

export type NotificationDetailResponse = {
  notification: AdminNotification;
};

export type NotificationBulkResponse = {
  modifiedCount?: number;
  deletedCount?: number;
};
