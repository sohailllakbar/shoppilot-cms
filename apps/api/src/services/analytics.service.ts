import { CategoryModel } from "../models/category.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel, orderStatuses, paymentStatuses } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { UserModel } from "../models/user.model.js";
import type {
  ProductAnalyticsQuery,
  RecentActivityQuery,
  SalesAnalyticsQuery
} from "../validations/analytics.validation.js";

type RevenueAggregationResult = {
  _id: null;
  totalRevenue: number;
};

type SalesAggregationResult = {
  _id: number;
  revenue: number;
  orders: number;
};

type CountAggregationResult<TKey extends string> = {
  _id: TKey;
  count: number;
};

type TopSellingProduct = {
  _id: string;
  name: string;
  image: string;
  totalSold: number;
  revenue: number;
};

const revenueOrderFilter = {
  status: "delivered"
};

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const startOfCurrentMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
};

const sumRevenue = async (createdAt?: { $gte: Date; $lt?: Date }) => {
  const [result] = await OrderModel.aggregate<RevenueAggregationResult>([
    {
      $match: {
        ...revenueOrderFilter,
        ...(createdAt ? { createdAt } : {})
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$totalAmount" }
      }
    }
  ]);

  return result?.totalRevenue ?? 0;
};

const countByField = async <TKey extends string>(fieldName: string) => {
  return OrderModel.aggregate<CountAggregationResult<TKey>>([
    {
      $group: {
        _id: `$${fieldName}`,
        count: { $sum: 1 }
      }
    }
  ]);
};

const fillMonthlyChart = (year: number, rows: SalesAggregationResult[]) => {
  const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return monthLabels.map((label, index) => {
    const row = rows.find((item) => item._id === index + 1);

    return {
      label,
      revenue: row?.revenue ?? 0,
      orders: row?.orders ?? 0
    };
  });
};

const fillDailyChart = (year: number, month: number, rows: SalesAggregationResult[]) => {
  const daysInMonth = new Date(year, month, 0).getDate();

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const row = rows.find((item) => item._id === day);

    return {
      label: String(day),
      revenue: row?.revenue ?? 0,
      orders: row?.orders ?? 0
    };
  });
};

export const getDashboardOverview = async () => {
  const today = startOfToday();
  const currentMonth = startOfCurrentMonth();

  const [
    totalProducts,
    activeProducts,
    lowStockProducts,
    totalCategories,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    totalRevenue,
    todayRevenue,
    monthlyRevenue,
    totalCustomers,
    totalReviews,
    pendingReviews,
    activeCoupons
  ] = await Promise.all([
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ isActive: true }),
    ProductModel.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
    CategoryModel.countDocuments(),
    OrderModel.countDocuments(),
    OrderModel.countDocuments({ status: "pending" }),
    OrderModel.countDocuments({ status: "delivered" }),
    OrderModel.countDocuments({ status: "cancelled" }),
    sumRevenue(),
    sumRevenue({ $gte: today }),
    sumRevenue({ $gte: currentMonth }),
    UserModel.countDocuments({ role: "customer" }),
    ReviewModel.countDocuments(),
    ReviewModel.countDocuments({ status: "pending" }),
    CouponModel.countDocuments({ isActive: true })
  ]);

  // Revenue intentionally counts delivered orders only and excludes cancelled orders.
  return {
    overview: {
      totalProducts,
      activeProducts,
      lowStockProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
      todayRevenue,
      monthlyRevenue,
      totalCustomers,
      totalReviews,
      pendingReviews,
      activeCoupons
    }
  };
};

export const getSalesAnalytics = async (query: SalesAnalyticsQuery) => {
  const match =
    query.period === "daily"
      ? {
          ...revenueOrderFilter,
          createdAt: {
            $gte: new Date(query.year, query.month - 1, 1),
            $lt: new Date(query.year, query.month, 1)
          }
        }
      : {
          ...revenueOrderFilter,
          createdAt: {
            $gte: new Date(query.year, 0, 1),
            $lt: new Date(query.year + 1, 0, 1)
          }
        };
  const groupBy = query.period === "daily" ? { $dayOfMonth: "$createdAt" } : { $month: "$createdAt" };
  const rows = await OrderModel.aggregate<SalesAggregationResult>([
    { $match: match },
    {
      $group: {
        _id: groupBy,
        revenue: { $sum: "$totalAmount" },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
  const chartData = query.period === "daily" ? fillDailyChart(query.year, query.month, rows) : fillMonthlyChart(query.year, rows);
  const totalRevenue = chartData.reduce((sum, item) => sum + item.revenue, 0);
  const totalOrders = chartData.reduce((sum, item) => sum + item.orders, 0);

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue: totalOrders === 0 ? 0 : Number((totalRevenue / totalOrders).toFixed(2)),
    chartData
  };
};

export const getOrderAnalytics = async () => {
  const [totalOrders, statusRows, paymentRows] = await Promise.all([
    OrderModel.countDocuments(),
    countByField<(typeof orderStatuses)[number]>("status"),
    countByField<(typeof paymentStatuses)[number]>("paymentStatus")
  ]);
  const statusBreakdown = orderStatuses.map((status) => ({
    status,
    count: statusRows.find((row) => row._id === status)?.count ?? 0
  }));
  const paymentBreakdown = paymentStatuses.map((paymentStatus) => ({
    paymentStatus,
    count: paymentRows.find((row) => row._id === paymentStatus)?.count ?? 0
  }));

  return {
    totalOrders,
    pending: statusBreakdown.find((item) => item.status === "pending")?.count ?? 0,
    confirmed: statusBreakdown.find((item) => item.status === "confirmed")?.count ?? 0,
    processing: statusBreakdown.find((item) => item.status === "processing")?.count ?? 0,
    shipped: statusBreakdown.find((item) => item.status === "shipped")?.count ?? 0,
    delivered: statusBreakdown.find((item) => item.status === "delivered")?.count ?? 0,
    cancelled: statusBreakdown.find((item) => item.status === "cancelled")?.count ?? 0,
    statusBreakdown,
    paymentBreakdown
  };
};

export const getProductAnalytics = async (query: ProductAnalyticsQuery) => {
  const threshold = query.lowStockThreshold;
  const [
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    featuredProducts,
    topSellingProducts,
    lowStockList
  ] = await Promise.all([
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ isActive: true }),
    ProductModel.countDocuments({ isActive: false }),
    ProductModel.countDocuments({ stock: { $gt: 0, $lte: threshold } }),
    ProductModel.countDocuments({ stock: 0 }),
    ProductModel.countDocuments({ isFeatured: true }),
    OrderModel.aggregate<TopSellingProduct>([
      { $match: { status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          totalSold: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.total" }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 }
    ]),
    ProductModel.find({ stock: { $gt: 0, $lte: threshold } })
      .select("name slug stock price discountPrice images isActive")
      .sort({ stock: 1 })
      .limit(10)
  ]);

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    featuredProducts,
    topSellingProducts: topSellingProducts.map((product) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      totalSold: product.totalSold,
      revenue: product.revenue
    })),
    lowStockList
  };
};

export const getRecentActivity = async (query: RecentActivityQuery) => {
  const [recentOrders, recentProducts, recentReviews, recentCoupons] = await Promise.all([
    OrderModel.find().sort({ createdAt: -1 }).limit(query.limit),
    ProductModel.find().select("name slug price discountPrice images stock isActive createdAt").sort({ createdAt: -1 }).limit(query.limit),
    ReviewModel.find().populate("product", "name slug").sort({ createdAt: -1 }).limit(query.limit),
    CouponModel.find().sort({ createdAt: -1 }).limit(query.limit)
  ]);

  return {
    recentOrders,
    recentProducts,
    recentReviews,
    recentCoupons
  };
};
