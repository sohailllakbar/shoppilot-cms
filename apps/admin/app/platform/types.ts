export type StoreStatus = "pending" | "active" | "suspended";
export type StorePlan = "free" | "starter" | "pro";

export type Store = {
  _id: string;
  name: string;
  slug: string;
  status: StoreStatus;
  plan: StorePlan;
  owner: string | null;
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

export type StoreDetailResponse = {
  store: Store;
};

export type StoreAdmin = {
  id: string;
  name: string;
  email: string;
  role: string;
  storeId: string | null;
};

export type StoreAdminResponse = {
  admin: StoreAdmin;
};

export type StoreOverviewAdmin = {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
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

export type StoreOverviewResponse = {
  store: Store;
  overview: {
    orderSummary: OrderSummary;
    productCount: number;
    customerCount: number;
  };
  admins: StoreOverviewAdmin[];
};

export type ResetPasswordResponse = {
  admin: StoreAdmin;
  newPassword: string;
};
