export type StoreStatus = "pending" | "active" | "suspended";
export type StorePlan = "free" | "starter" | "pro";

export type Store = {
  _id: string;
  name: string;
  slug: string;
  status: StoreStatus;
  plan: StorePlan;
  owner: string | null;
  /** Made by the demo-shop command. */
  isDemo?: boolean;
  /** A web address of its own, such as "noor.pk". */
  ownAddress?: { name: string; provenAt?: string | null; liveSince?: string | null } | null;
  createdAt: string;
  updatedAt: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type StoreListResponse = {
  items: Store[];
  pagination: Pagination;
};

export type StaffTier = "owner" | "manager" | "staff" | "viewer";

export type StoreAdmin = {
  id: string;
  name: string;
  email: string;
  role: string;
  staffTier: StaffTier | null;
  storeId: string | null;
};

export type StoreAdminResponse = {
  admin: StoreAdmin;
  emailed: boolean;
};

export type StoreOverviewAdmin = {
  _id: string;
  name: string;
  email: string;
  staffTier: StaffTier | null;
  isActive: boolean;
  lastLoginAt: string | null;
  /** Since when they need a code from the phone. */
  secondStepSince?: string | null;
  createdAt: string;
};

export type OrderSummary = {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  unpaidOrders: number;
  paidOrders: number;
  failedPayments: number;
  refundedPayments: number;
  totalOrderValue: number;
  deliveredRevenue: number;
  openOrderValue: number;
};

export type PlanUsage = {
  plan: StorePlan;
  products: { used: number; limit: number | null };
  staffAccounts: { used: number; limit: number | null };
};

export type StoreOverviewResponse = {
  store: Store;
  overview: {
    orderSummary: OrderSummary;
    productCount: number;
    customerCount: number;
    currencySymbol: string;
  };
  admins: StoreOverviewAdmin[];
  planUsage: PlanUsage;
};

export type ResetPasswordResponse = {
  admin: StoreAdmin;
  newPassword: string;
  emailed: boolean;
};

export type TopStore = {
  storeId: string;
  name: string;
  slug: string;
  revenue: number;
  currencySymbol: string;
  orders: number;
};

export type PlatformOverviewResponse = {
  stores: {
    total: number;
    byStatus: Record<StoreStatus, number>;
  };
  orderSummary: OrderSummary;
  productCount: number;
  customerCount: number;
  /** One amount for each currency. */
  sales: Array<{ currency: string; symbol: string; revenue: number; orders: number }>;
  topStores: TopStore[];
};

export type ImpersonateResponse = {
  token: string;
  expiresInMinutes: number;
  admin: StoreAdmin;
  store: { id: string; name: string; slug: string };
};

export type AuditLogAction =
  | "store.created"
  | "store.updated"
  | "store.activated"
  | "store.suspended"
  | "store.reactivated"
  | "store.deleted"
  | "store.admin_created"
  | "store.admin_updated"
  | "store.admin_password_reset"
  | "store.admin_second_step_removed"
  | "store.copy_made"
  | "store.copy_opened"
  | "store.card_account_changed"
  | "store.impersonation_started";

export type AuditLogEntry = {
  _id: string;
  action: AuditLogAction;
  actorId: string;
  actorEmail: string;
  storeId: string | null;
  storeSlug: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AuditLogListResponse = {
  items: AuditLogEntry[];
  pagination: Pagination;
};
