export type DashboardOverview = {
  overview: {
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
    totalCategories: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    todayRevenue: number;
    monthlyRevenue: number;
    /** Delivered orders whose payment was later refunded — already excluded from totalRevenue/todayRevenue/monthlyRevenue. */
    refundedRevenue: number;
    totalCustomers: number;
    totalReviews: number;
    pendingReviews: number;
    activeCoupons: number;
  };
};

export const analyticsRangeOptions = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last_7_days", label: "Last 7 days" },
  { key: "last_30_days", label: "Last 30 days" },
  { key: "month_to_date", label: "Month to date" },
  { key: "last_month", label: "Last month" }
] as const;

export type AnalyticsRangeKey = (typeof analyticsRangeOptions)[number]["key"];

export type MetricWithDelta = {
  current: number;
  previous: number;
  /** null when the previous period was 0 — a percent change from zero is undefined, render as "New" rather than a fabricated number. */
  deltaPercent: number | null;
};

export type AnalyticsKpis = {
  range: { key: AnalyticsRangeKey; from: string; to: string };
  comparisonRange: { from: string; to: string };
  metrics: {
    revenue: MetricWithDelta;
    refundedRevenue: MetricWithDelta;
    orders: MetricWithDelta;
    newCustomers: MetricWithDelta;
    averageOrderValue: MetricWithDelta;
  };
};

export type AnalyticsTrendPoint = {
  date: string;
  label: string;
  revenue: number;
  orders: number;
};

export type AnalyticsTrend = {
  range: { key: AnalyticsRangeKey; from: string; to: string };
  granularity: "hour" | "day";
  points: AnalyticsTrendPoint[];
};

export type SalesAnalytics = {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  chartData: Array<{
    label: string;
    revenue: number;
    orders: number;
  }>;
};

export type OrderAnalytics = {
  totalOrders: number;
  pending: number;
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  statusBreakdown: Array<{ status: string; count: number }>;
  /** Not paid and not cancelled. */
  outstanding: number;
  paymentBreakdown: Array<{ paymentStatus: string; count: number }>;
};

export type ProductAnalytics = {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  featuredProducts: number;
  topSellingProducts: Array<{
    product: string;
    name: string;
    image: string;
    totalSold: number;
    revenue: number;
    /** Units sold in the last 30 days vs the 30 before that. null when the prior window was 0 (no baseline to compare against). */
    growthPercent: number | null;
  }>;
  lowStockList: Array<{
    _id: string;
    name: string;
    slug: string;
    stock: number;
    price: number;
    discountPrice: number | null;
    images: string[];
    isActive: boolean;
    /** Current stock ÷ average daily sales over the last 30 days, rounded. null when there's no recent sales history to estimate from. */
    daysOfCover: number | null;
  }>;
};

export type PlanUsage = {
  plan: "free" | "starter" | "pro";
  products: { used: number; limit: number | null };
  staffAccounts: { used: number; limit: number | null };
};

export type CustomerOverview = {
  totalCustomers: number;
  /** Unique customers (by email) with at least one real, revenue-counted order — includes guest checkouts. */
  purchasers: number;
  /** Percent of purchasers with 2+ real orders. null when there are no purchasers yet. */
  repeatCustomerRate: number | null;
  averageLifetimeValue: number;
  topCustomers: Array<{ email: string; name: string; totalSpent: number; orderCount: number }>;
};

export type OnboardingStep = {
  id: string;
  label: string;
  description: string;
  /** Empty when nothing in the admin can fix it. */
  href: string;
  /** Customers are misled or orders go wrong until this is fixed. */
  required: boolean;
  done: boolean;
};

export type OnboardingStatus = {
  dismissed: boolean;
  steps: OnboardingStep[];
  completedCount: number;
  totalCount: number;
  requiredLeft: number;
};

export type RecentActivity = {
  recentOrders: Array<Record<string, unknown>>;
  recentProducts: Array<Record<string, unknown>>;
  recentReviews: Array<Record<string, unknown>>;
  recentCoupons: Array<Record<string, unknown>>;
};
