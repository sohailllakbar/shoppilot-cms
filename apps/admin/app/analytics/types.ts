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
    totalCustomers: number;
    totalReviews: number;
    pendingReviews: number;
    activeCoupons: number;
  };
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
  }>;
};

export type RecentActivity = {
  recentOrders: Array<Record<string, unknown>>;
  recentProducts: Array<Record<string, unknown>>;
  recentReviews: Array<Record<string, unknown>>;
  recentCoupons: Array<Record<string, unknown>>;
};
