export type CustomerStats = {
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderAt: string | null;
  totalInvoices: number;
  paidInvoices: number;
  totalPaid: number;
  totalDue: number;
  totalReturns: number;
  totalRefunded: number;
  totalReviews: number;
  totalContactMessages: number;
  wishlistItems: number;
  cartItems: number;
  cartSubtotal: number;
  newsletter: {
    status: string;
    acceptsMarketing: boolean;
    subscribedAt: string | null;
    unsubscribedAt: string | null;
  } | null;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  status: "active" | "blocked";
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  profile: {
    id?: string;
    phone: string;
    tags: string[];
    internalNotes: string;
    lastContactedAt: string | null;
  };
  stats: CustomerStats;
};

export type CustomerListResponse = {
  customers: Customer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type CustomerSummaryResponse = {
  summary: {
    totalCustomers: number;
    activeCustomers: number;
    inactiveCustomers: number;
    blockedCustomers: number;
    newsletterSubscribers: number;
    totalOrders: number;
    totalRevenue: number;
    totalReturnRequests: number;
    totalRefunded: number;
  };
};

export type CustomerDetailResponse = {
  customer: Customer;
};
