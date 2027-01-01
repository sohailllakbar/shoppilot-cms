import type { QueryFilter, Types } from "mongoose";
import { env } from "../config/env.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel, orderStatuses, paymentStatuses, type Order } from "../models/order.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { UserModel } from "../models/user.model.js";
import { getPublicAnnouncementBar } from "./announcementBar.service.js";
import { getPublicHeroSection } from "./heroSection.service.js";
import { outstandingOrderFilter } from "./order.service.js";
import { getRealOffers } from "./sale.service.js";
import { countSampleProducts } from "./sampleProducts.service.js";
import { checkShop } from "./shopCheck.service.js";
import { realAddress } from "./orderEmail.service.js";
import { defaultSettings, getStoreCountry, getStoreSettings, getStoreTimeZone } from "./settings.service.js";
import { DAY_MS, resolveAnalyticsRange, type DateRange } from "../utils/date-ranges.js";
import { promisesWrongDelivery } from "../utils/free-delivery.js";
import { localeOf } from "../utils/habits.js";
import { logger } from "../utils/logger.js";
import { isEmailConfigured } from "../utils/mailer.js";
import { roundMoney } from "../utils/money.js";
import { findTooBigPromise } from "../utils/offers.js";
import { availablePaymentMethods } from "../utils/payment-methods.js";
import { ordersOfSomebody, personKey } from "../utils/person.js";
import { buildSetupSteps, isLocalAddress, type SetupStep } from "../utils/setup-steps.js";
import { orderingClosedReason } from "../utils/store-open.js";
import { startOfDayInTimeZone, startOfHourInTimeZone, startOfMonthInTimeZone } from "../utils/timezone.js";
import type {
  AnalyticsKpisQuery,
  AnalyticsTrendQuery,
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

/**
 * A product's real sellable stock is its base `stock` field for a simple
 * product, but the *sum of its enabled variants' stock* for a variant-based
 * one (product.model.ts) — the base field isn't kept in sync with variants
 * and isn't what "out of stock" means to a merchant selling by size/color.
 * Disabled variants are excluded: they aren't purchasable, so their stock
 * shouldn't count as available inventory.
 */
const effectiveStockStage = {
  $addFields: {
    effectiveStock: {
      $cond: [
        { $gt: [{ $size: { $ifNull: ["$variants", []] } }, 0] },
        {
          $sum: {
            $map: {
              input: { $filter: { input: "$variants", as: "variant", cond: { $eq: ["$$variant.enabled", true] } } },
              as: "variant",
              in: "$$variant.stock"
            }
          }
        },
        "$stock"
      ]
    }
  }
};

type ProductStockRow = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  isActive: boolean;
  effectiveStock: number;
};

type ProductVelocityRow = { _id: Types.ObjectId; unitsSold: number };

// Every order aggregate in this file should exclude source:"test" by
// default — orders created by QA/Postman/verify-*.ts scripts, tagged going
// forward (see order.model.ts's orderSources comment; nothing retroactively
// tags existing untagged orders, so those keep showing exactly as before).
export const notTestOrderFilter = { source: { $ne: "test" } } satisfies QueryFilter<Order>;

// "Revenue" here is net of refunds: delivered orders whose payment was never
// refunded. A delivered order that's later refunded must not keep counting
// as revenue just because delivery already happened — the money didn't
// actually stay with the store. A partly refunded order counts for what is left.
const revenueOrderFilter = {
  ...notTestOrderFilter,
  status: "delivered",
  paymentStatus: { $ne: "refunded" }
} satisfies QueryFilter<Order>;

// The gross figure this filter excludes — surfaced separately so revenue
// numbers stay honest about what was taken out, instead of a bare net total
// with no explanation of why it's lower than "all delivered orders."
const refundedRevenueFilter = {
  ...notTestOrderFilter,
  status: "delivered",
  $or: [{ paymentStatus: "refunded" }, { refundedAmount: { $gt: 0 } }]
};

// Orders marked as refunded before refundedAmount existed were refunded in full.
const refundedPart = { $cond: [{ $eq: ["$paymentStatus", "refunded"] }, "$totalAmount", { $ifNull: ["$refundedAmount", 0] }] };
export const keptPart = { $subtract: ["$totalAmount", refundedPart] };


const startOfToday = (timeZone: string) => startOfDayInTimeZone(new Date(), timeZone);

const startOfCurrentMonth = (timeZone: string) => startOfMonthInTimeZone(new Date(), timeZone);

const sumRevenue = async (filter: Record<string, unknown>, createdAt?: { $gte: Date; $lt?: Date }) => {
  const amount = filter === refundedRevenueFilter ? refundedPart : keptPart;
  const [result] = await OrderModel.aggregate<RevenueAggregationResult>([
    {
      $match: {
        ...filter,
        ...(createdAt ? { createdAt } : {})
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: amount }
      }
    }
  ]);

  return roundMoney(result?.totalRevenue ?? 0);
};

const countByField = async <TKey extends string>(fieldName: string) => {
  return OrderModel.aggregate<CountAggregationResult<TKey>>([
    { $match: notTestOrderFilter },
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
      revenue: roundMoney(row?.revenue ?? 0),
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
      revenue: roundMoney(row?.revenue ?? 0),
      orders: row?.orders ?? 0
    };
  });
};

export const getDashboardOverview = async () => {
  const startedAt = performance.now();

  const timeZone = await getStoreTimeZone();
  const today = startOfToday(timeZone);
  const currentMonth = startOfCurrentMonth(timeZone);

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
    refundedRevenue,
    totalCustomers,
    totalReviews,
    pendingReviews,
    activeCoupons
  ] = await Promise.all([
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ isActive: true }),
    ProductModel.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
    CategoryModel.countDocuments(),
    OrderModel.countDocuments(notTestOrderFilter),
    OrderModel.countDocuments({ ...notTestOrderFilter, status: "pending" }),
    OrderModel.countDocuments({ ...notTestOrderFilter, status: "delivered" }),
    OrderModel.countDocuments({ ...notTestOrderFilter, status: "cancelled" }),
    sumRevenue(revenueOrderFilter),
    sumRevenue(revenueOrderFilter, { $gte: today }),
    sumRevenue(revenueOrderFilter, { $gte: currentMonth }),
    sumRevenue(refundedRevenueFilter),
    UserModel.countDocuments({ role: "customer" }),
    ReviewModel.countDocuments(),
    ReviewModel.countDocuments({ status: "pending" }),
    CouponModel.countDocuments({ isActive: true })
  ]);

  // Revenue counts delivered, non-refunded orders only and excludes
  // cancelled orders; refundedRevenue is exposed separately so the UI can
  // show merchants what was taken out, not just a smaller unexplained number.
  const result = {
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
      refundedRevenue,
      totalCustomers,
      totalReviews,
      pendingReviews,
      activeCoupons
    }
  };

  logger.info("analytics.getDashboardOverview", {
    durationMs: Math.round(performance.now() - startedAt),
    timeZone
  });

  return result;
};

type PeriodMetrics = {
  revenue: number;
  refundedRevenue: number;
  orders: number;
  deliveredOrders: number;
  newCustomers: number;
  averageOrderValue: number;
};

const computePeriodMetrics = async (period: DateRange): Promise<PeriodMetrics> => {
  const createdAt = { $gte: period.from, $lt: period.to };

  const [revenue, refundedRevenue, orders, deliveredOrders, newCustomers] = await Promise.all([
    sumRevenue(revenueOrderFilter, createdAt),
    sumRevenue(refundedRevenueFilter, createdAt),
    // "Orders" here is every order placed in the window, any status — a
    // merchant asking "how many orders this week" means order volume, not
    // just the ones that made it to delivered. deliveredOrders (below) is
    // the separate, narrower count revenue/AOV are actually built from.
    OrderModel.countDocuments({ ...notTestOrderFilter, createdAt }),
    OrderModel.countDocuments({ ...revenueOrderFilter, createdAt }),
    // New signups in the window, not "customers who ordered" — a distinct,
    // narrower metric (repeat-purchase analysis) this isn't attempting to be.
    UserModel.countDocuments({ role: "customer", createdAt })
  ]);

  return {
    revenue,
    refundedRevenue,
    orders,
    deliveredOrders,
    newCustomers,
    averageOrderValue: deliveredOrders > 0 ? roundMoney(revenue / deliveredOrders) : 0
  };
};

export type MetricWithDelta = {
  current: number;
  previous: number;
  /** null when `previous` was 0 — a percent change from zero is undefined, not infinite or 0. The UI should render this as "New" rather than a fabricated number. */
  deltaPercent: number | null;
};

export const withDelta = (current: number, previous: number): MetricWithDelta => ({
  current,
  previous,
  deltaPercent: previous === 0 ? (current === 0 ? 0 : null) : Number((((current - previous) / previous) * 100).toFixed(1))
});

/**
 * Range-scoped KPIs with a like-for-like comparison period (see
 * date-ranges.ts for exactly what each range compares against). Powers the
 * Dashboard's KPI deltas and, later, the trend chart — both need the same
 * current-vs-previous shape, so this is the one place that computes it.
 */
export const getAnalyticsKpis = async (query: AnalyticsKpisQuery) => {
  const startedAt = performance.now();

  const timeZone = await getStoreTimeZone();
  const { current, previous } = resolveAnalyticsRange(
    query.range,
    timeZone,
    query.range === "custom" && query.from && query.to ? { from: query.from, to: query.to } : undefined
  );

  const [currentMetrics, previousMetrics] = await Promise.all([computePeriodMetrics(current), computePeriodMetrics(previous)]);

  const result = {
    range: { key: query.range, from: current.from.toISOString(), to: current.to.toISOString() },
    comparisonRange: { from: previous.from.toISOString(), to: previous.to.toISOString() },
    metrics: {
      revenue: withDelta(currentMetrics.revenue, previousMetrics.revenue),
      refundedRevenue: withDelta(currentMetrics.refundedRevenue, previousMetrics.refundedRevenue),
      orders: withDelta(currentMetrics.orders, previousMetrics.orders),
      newCustomers: withDelta(currentMetrics.newCustomers, previousMetrics.newCustomers),
      averageOrderValue: withDelta(currentMetrics.averageOrderValue, previousMetrics.averageOrderValue)
    }
  };

  logger.info("analytics.getAnalyticsKpis", {
    durationMs: Math.round(performance.now() - startedAt),
    timeZone,
    range: query.range
  });

  return result;
};

export type TrendGranularity = "hour" | "day";

/**
 * Only "hour" and "day" — every range the UI actually offers (today,
 * yesterday, 7d, 30d, month-to-date, last-month) spans at most 31 days, so a
 * "week" bucket is never needed here. A week bucket would also need its own
 * alignment logic (Mongo's $dateTrunc "week" unit truncates to a fixed
 * weekday, not to whatever weekday the range happens to start on) — left
 * out deliberately rather than shipped half-verified for a case nothing
 * calls yet. A custom range longer than a month or so still renders, just
 * as a busier daily chart, instead of introducing that risk.
 */
export const resolveTrendGranularity = (range: DateRange): TrendGranularity => (range.to.getTime() - range.from.getTime() <= DAY_MS ? "hour" : "day");

const HOUR_MS = 60 * 60 * 1000;

/**
 * Every preset range's `from` is already a store-local hour/day boundary
 * (see date-ranges.ts, built from startOfDayInTimeZone/startOfMonthInTimeZone),
 * so stepping in fixed real-time increments from it stays aligned to local
 * boundaries throughout. A *custom* range's `from` is whatever the caller
 * supplied — arbitrary, not necessarily boundary-aligned — so this always
 * anchors the first bucket to the local boundary containing `range.from`
 * first. Without that anchor, custom-range buckets would drift out of sync
 * with $dateTrunc's own local-boundary truncation in getAnalyticsTrend,
 * and every point would silently come back zero (the two would never share
 * a timestamp to match on). The first bucket can therefore start slightly
 * before `range.from` for a custom range — a chart bucket represents the
 * store's full local hour/day, even one only partially covered by the
 * selected range, which is the standard convention (Google Analytics etc.
 * do the same) rather than a fabricated partial-bucket label.
 */
export const generateTrendBuckets = (range: DateRange, granularity: TrendGranularity, timeZone: string): Date[] => {
  const stepMs = granularity === "hour" ? HOUR_MS : DAY_MS;
  const alignedStart = granularity === "hour" ? startOfHourInTimeZone(range.from, timeZone) : startOfDayInTimeZone(range.from, timeZone);
  const buckets: Date[] = [];

  for (let cursor = alignedStart.getTime(); cursor < range.to.getTime(); cursor += stepMs) {
    buckets.push(new Date(cursor));
  }

  return buckets;
};

/** "5 Jan" and "14:00" in London, "Jan 5" and "2 PM" in New York. Shops in Pakistan read "Jan 5" since the first day. */
export const formatBucketLabel = (date: Date, granularity: TrendGranularity, timeZone: string, country?: string | null) => {
  const locale = localeOf(country) === "en-PK" ? "en-US" : localeOf(country);
  return new Intl.DateTimeFormat(locale, granularity === "hour" ? { timeZone, hour: "numeric", ...(locale === "en-GB" ? { minute: "2-digit" } : { hour12: true }) } : { timeZone, month: "short", day: "numeric" }).format(date);
};

type TrendBucketRow = { _id: Date; value: number };

/**
 * Revenue and order-volume trend for the current period of the given range,
 * bucketed by hour or day (see resolveTrendGranularity) in the store's own
 * timezone — powers the Dashboard's chart. Uses $dateTrunc with an explicit
 * timezone (MongoDB 5.0+) so bucket boundaries are the store's local
 * hour/day, not the server's or UTC's; those boundaries are constructed to
 * line up exactly with generateTrendBuckets's stepping from the same
 * range.from, so every aggregated row matches a real bucket by timestamp
 * equality — no separate reconciliation/rounding needed.
 */
export const getAnalyticsTrend = async (query: AnalyticsTrendQuery) => {
  const startedAt = performance.now();

  const [timeZone, country] = await Promise.all([getStoreTimeZone(), getStoreCountry()]);
  const { current } = resolveAnalyticsRange(
    query.range,
    timeZone,
    query.range === "custom" && query.from && query.to ? { from: query.from, to: query.to } : undefined
  );
  const granularity = resolveTrendGranularity(current);
  const buckets = generateTrendBuckets(current, granularity, timeZone);

  const bucketExpression = { $dateTrunc: { date: "$createdAt", unit: granularity, timezone: timeZone } };

  const [revenueRows, orderRows] = await Promise.all([
    OrderModel.aggregate<TrendBucketRow>([
      { $match: { ...revenueOrderFilter, createdAt: { $gte: current.from, $lt: current.to } } },
      { $group: { _id: bucketExpression, value: { $sum: keptPart } } }
    ]),
    OrderModel.aggregate<TrendBucketRow>([
      { $match: { ...notTestOrderFilter, createdAt: { $gte: current.from, $lt: current.to } } },
      { $group: { _id: bucketExpression, value: { $sum: 1 } } }
    ])
  ]);

  const revenueByBucket = new Map(revenueRows.map((row) => [row._id.getTime(), row.value]));
  const ordersByBucket = new Map(orderRows.map((row) => [row._id.getTime(), row.value]));

  const points = buckets.map((bucketStart) => ({
    date: bucketStart.toISOString(),
    label: formatBucketLabel(bucketStart, granularity, timeZone, country),
    revenue: roundMoney(revenueByBucket.get(bucketStart.getTime()) ?? 0),
    orders: ordersByBucket.get(bucketStart.getTime()) ?? 0
  }));

  const result = {
    range: { key: query.range, from: current.from.toISOString(), to: current.to.toISOString() },
    granularity,
    points
  };

  logger.info("analytics.getAnalyticsTrend", {
    durationMs: Math.round(performance.now() - startedAt),
    timeZone,
    range: query.range,
    granularity,
    points: points.length
  });

  return result;
};

export const getSalesAnalytics = async (query: SalesAnalyticsQuery) => {
  // A month begins at midnight in the store, not in London.
  const timeZone = await getStoreTimeZone();
  const monthStart = (month: number) => startOfMonthInTimeZone(new Date(Date.UTC(query.year, month, 15)), timeZone);
  const match =
    query.period === "daily"
      ? {
          ...revenueOrderFilter,
          createdAt: {
            $gte: monthStart(query.month - 1),
            $lt: monthStart(query.month)
          }
        }
      : {
          ...revenueOrderFilter,
          createdAt: {
            $gte: monthStart(0),
            $lt: monthStart(12)
          }
        };
  const groupBy = query.period === "daily" ? { $dayOfMonth: { date: "$createdAt", timezone: timeZone } } : { $month: { date: "$createdAt", timezone: timeZone } };
  const rows = await OrderModel.aggregate<SalesAggregationResult>([
    { $match: match },
    {
      $group: {
        _id: groupBy,
        revenue: { $sum: keptPart },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
  const chartData = query.period === "daily" ? fillDailyChart(query.year, query.month, rows) : fillMonthlyChart(query.year, rows);
  const totalRevenue = roundMoney(chartData.reduce((sum, item) => sum + item.revenue, 0));
  const totalOrders = chartData.reduce((sum, item) => sum + item.orders, 0);

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue: totalOrders === 0 ? 0 : roundMoney(totalRevenue / totalOrders),
    chartData
  };
};

export const getOrderAnalytics = async () => {
  const [totalOrders, outstanding, statusRows, paymentRows] = await Promise.all([
    OrderModel.countDocuments(notTestOrderFilter),
    OrderModel.countDocuments(outstandingOrderFilter),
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
    outstanding,
    statusBreakdown,
    paymentBreakdown
  };
};

export const getProductAnalytics = async (query: ProductAnalyticsQuery) => {
  const threshold = query.lowStockThreshold;
  const now = new Date();
  const last30Start = new Date(now.getTime() - 30 * DAY_MS);
  const prev30Start = new Date(now.getTime() - 60 * DAY_MS);

  const [
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockCountRows,
    outOfStockCountRows,
    featuredProducts,
    sampleProducts,
    topSellingProducts,
    lowStockCandidates,
    velocityLast30Rows,
    velocityPrev30Rows
  ] = await Promise.all([
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ isActive: true }),
    ProductModel.countDocuments({ isActive: false }),
    ProductModel.aggregate<{ count: number }>([effectiveStockStage, { $match: { effectiveStock: { $gt: 0, $lte: threshold } } }, { $count: "count" }]),
    ProductModel.aggregate<{ count: number }>([effectiveStockStage, { $match: { effectiveStock: 0 } }, { $count: "count" }]),
    ProductModel.countDocuments({ isFeatured: true }),
    countSampleProducts(),
    OrderModel.aggregate<TopSellingProduct>([
      { $match: { ...notTestOrderFilter, status: { $ne: "cancelled" } } },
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
    // Over-fetch within the already-small "at or below threshold" pool (not
    // the whole catalog) so re-ranking by velocity below can promote a
    // fast-moving product that's slightly less low than the very lowest,
    // without needing a full-catalog velocity join to do it.
    ProductModel.aggregate<ProductStockRow>([
      effectiveStockStage,
      { $match: { effectiveStock: { $gt: 0, $lte: threshold } } },
      { $project: { name: 1, slug: 1, price: 1, discountPrice: 1, images: 1, isActive: 1, effectiveStock: 1 } },
      { $sort: { effectiveStock: 1 } },
      { $limit: 30 }
    ]),
    OrderModel.aggregate<ProductVelocityRow>([
      { $match: { ...notTestOrderFilter, status: { $ne: "cancelled" }, createdAt: { $gte: last30Start } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", unitsSold: { $sum: "$items.quantity" } } }
    ]),
    OrderModel.aggregate<ProductVelocityRow>([
      { $match: { ...notTestOrderFilter, status: { $ne: "cancelled" }, createdAt: { $gte: prev30Start, $lt: last30Start } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", unitsSold: { $sum: "$items.quantity" } } }
    ])
  ]);

  const lowStockProducts = lowStockCountRows[0]?.count ?? 0;
  const outOfStockProducts = outOfStockCountRows[0]?.count ?? 0;

  const velocityLast30ByProduct = new Map(velocityLast30Rows.map((row) => [String(row._id), row.unitsSold]));
  const velocityPrev30ByProduct = new Map(velocityPrev30Rows.map((row) => [String(row._id), row.unitsSold]));

  // Days of cover = current stock ÷ average daily sales over the last 30
  // days. A product selling fast with only a little stock left (low
  // daysOfCover) is a real stockout risk, worth surfacing above a product
  // that's just as low in raw units but hasn't sold in months — raw stock
  // ascending alone can't tell those two apart.
  const lowStockList = lowStockCandidates
    .map((product) => {
      const unitsSoldLast30 = velocityLast30ByProduct.get(String(product._id)) ?? 0;
      const dailyVelocity = unitsSoldLast30 / 30;
      const daysOfCover = dailyVelocity > 0 ? Math.round(product.effectiveStock / dailyVelocity) : null;

      return {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        stock: product.effectiveStock,
        price: product.price,
        discountPrice: product.discountPrice,
        images: product.images,
        isActive: product.isActive,
        daysOfCover
      };
    })
    .sort((left, right) => {
      if (left.daysOfCover !== null && right.daysOfCover !== null) return left.daysOfCover - right.daysOfCover;
      if (left.daysOfCover !== null) return -1;
      if (right.daysOfCover !== null) return 1;
      return left.stock - right.stock;
    })
    .slice(0, 10);

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    featuredProducts,
    sampleProducts,
    topSellingProducts: topSellingProducts.map((product) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      totalSold: product.totalSold,
      revenue: roundMoney(product.revenue),
      // Recent momentum (last 30 days vs the 30 before that), not a
      // redefinition of the all-time ranking above — a product can be an
      // all-time bestseller while currently cooling off, or vice versa, and
      // a merchant benefits from seeing both facts rather than one hiding
      // the other.
      growthPercent: withDelta(velocityLast30ByProduct.get(String(product._id)) ?? 0, velocityPrev30ByProduct.get(String(product._id)) ?? 0).deltaPercent
    })),
    lowStockList
  };
};

export type CustomerOverview = {
  totalCustomers: number;
  /** Unique customers (by email, or by phone without one) with at least one real, revenue-counted order — includes guest checkouts, which a registered-accounts count would miss. */
  purchasers: number;
  /** Percent of purchasers with 2+ real orders. null (not 0) when there are no purchasers yet — there is no rate to report. */
  repeatCustomerRate: number | null;
  /** Lifetime spend / purchasers. 0 when there are no purchasers yet. */
  averageLifetimeValue: number;
  topCustomers: Array<{ email: string; name: string; totalSpent: number; orderCount: number }>;
};

export const getCustomerOverview = async (): Promise<CustomerOverview> => {
  const [totalCustomers, topCustomersRows, purchaserStatsRows] = await Promise.all([
    UserModel.countDocuments({ role: "customer" }),
    OrderModel.aggregate<{ _id: string; name: string; totalSpent: number; orderCount: number }>([
      { $match: { ...revenueOrderFilter, ...ordersOfSomebody } },
      {
        $group: {
          _id: personKey,
          name: { $first: "$customerName" },
          totalSpent: { $sum: "$totalAmount" },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 }
    ]),
    OrderModel.aggregate<{ _id: null; purchasers: number; repeatPurchasers: number; totalSpent: number }>([
      { $match: { ...revenueOrderFilter, ...ordersOfSomebody } },
      { $group: { _id: personKey, orderCount: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
      {
        $group: {
          _id: null,
          purchasers: { $sum: 1 },
          repeatPurchasers: { $sum: { $cond: [{ $gte: ["$orderCount", 2] }, 1, 0] } },
          totalSpent: { $sum: "$spent" }
        }
      }
    ])
  ]);

  const purchaserStats = purchaserStatsRows[0] ?? { purchasers: 0, repeatPurchasers: 0, totalSpent: 0 };

  return {
    totalCustomers,
    purchasers: purchaserStats.purchasers,
    repeatCustomerRate:
      purchaserStats.purchasers > 0 ? Math.round((purchaserStats.repeatPurchasers / purchaserStats.purchasers) * 1000) / 10 : null,
    averageLifetimeValue: purchaserStats.purchasers > 0 ? roundMoney(purchaserStats.totalSpent / purchaserStats.purchasers) : 0,
    topCustomers: topCustomersRows.map((row) => ({
      email: row._id,
      name: row.name,
      totalSpent: roundMoney(row.totalSpent),
      orderCount: row.orderCount
    }))
  };
};

export type OnboardingStatus = {
  dismissed: boolean;
  steps: SetupStep[];
  completedCount: number;
  totalCount: number;
  /** Open steps that mislead customers or lose orders. The dashboard keeps showing these after a dismissal. */
  requiredLeft: number;
};

/**
 * Every step is derived live from real data — never a persisted "completed"
 * flag — so it can never drift out of sync with what's actually true (e.g.
 * a product being deleted after the step was marked done). Only "dismissed"
 * is persisted (Settings.onboardingDismissedAt), because that's a genuine
 * user preference with no underlying data to derive it from.
 */
/** Categories, and collections filled by hand, that a shopper can open and find nothing in. */
const findEmptyShelves = async () => {
  const [categories, collections] = await Promise.all([
    ProductModel.distinct("category", { isActive: true }).then((filled) => CategoryModel.find({ isActive: true, _id: { $nin: filled } }).select("name").sort({ sortOrder: 1 }).lean()),
    CollectionModel.find({ isActive: true, sourceType: "manual" }).select("name linkedProducts").sort({ sortOrder: 1 }).lean()
  ]);
  const live = new Set((await ProductModel.distinct("_id", { isActive: true, _id: { $in: collections.flatMap(({ linkedProducts }) => linkedProducts ?? []) } })).map(String));
  const names = [...categories, ...collections.filter(({ linkedProducts }) => !linkedProducts?.some((id) => live.has(String(id))))].map(({ name }) => name);
  return { names, href: categories.length ? "/categories" : "/collections" };
};

export const getOnboardingStatus = async (): Promise<OnboardingStatus> => {
  const [sampleProducts, emptyShelves, sellableProduct, category, coupon, order, settings, announcementBar, hero, sections, offers] = await Promise.all([
    countSampleProducts(),
    findEmptyShelves(),
    ProductModel.exists({ isActive: true, stock: { $gt: 0 }, isSample: { $ne: true } }),
    CategoryModel.exists({}),
    CouponModel.exists({}),
    OrderModel.exists(notTestOrderFilter),
    // The same settings shoppers see, made on the spot when the shop has none yet.
    getStoreSettings(),
    getPublicAnnouncementBar(),
    getPublicHeroSection("home"),
    PageSectionModel.find({ isActive: true, type: { $nin: ["hero", "reviews"] } }).lean(),
    getRealOffers()
  ]);
  const most = Math.max(offers.products, offers.codes);
  // Only what shoppers see: the fields of an older hero stay saved after a new one is published.
  const shownHero = hero.hero && (hero.hero.textOverImage ?? hero.hero.split ?? hero.hero.banner ?? hero.hero.bannerSlider ?? [hero.hero.content, hero.hero.buttons, hero.hero.mobileContent, hero.hero.heroStyle === "slider" && hero.hero.slider]);

  const isOwn = (key: "storeName" | "storeDescription" | "metaDescription") => Boolean(settings?.[key]) && settings?.[key] !== defaultSettings[key];
  const messages = announcementBar.settings.isEnabled ? announcementBar.items.map((item) => item.text) : [];
  const tooBigMessage = findTooBigPromise(messages, most);
  const emails = settings ? [settings.storeEmail, settings.supportEmail] : [defaultSettings.storeEmail];

  const steps = buildSetupSteps({
    faults: await checkShop({ hero: shownHero, bar: announcementBar.settings.isEnabled ? announcementBar.items : [] }),
    sampleProducts,
    emptyShelves,
    hasSellableProduct: Boolean(sellableProduct),
    isTakingOrders: !orderingClosedReason(settings),
    hasCategory: Boolean(category),
    hasCoupon: Boolean(coupon),
    hasOrder: Boolean(order),
    hasOwnName: isOwn("storeName"),
    placeholderEmails: [...new Set(emails.filter((email) => !realAddress(email)))],
    hasPhone: Boolean(settings?.storePhone || settings?.socialLinks?.whatsapp),
    hasLogo: Boolean(settings?.logo),
    hasOwnDescription: isOwn("storeDescription") && isOwn("metaDescription"),
    hasPaymentMethod: availablePaymentMethods(settings).length > 0,
    canSendEmail: isEmailConfigured(),
    emailLinksWork: !isLocalAddress(env.storefrontUrl),
    wrongDeliveryMessage: messages.find((text) => promisesWrongDelivery(text, settings?.freeDeliveryThreshold ?? 0)) ?? "",
    tooBigOffer: tooBigMessage
      ? { text: tooBigMessage, href: "/announcement-bar" }
      : { text: findTooBigPromise(JSON.parse(JSON.stringify([shownHero, sections])), most), href: "/website-builder" },
    biggestDiscount: most
  });

  return {
    dismissed: Boolean(settings?.onboardingDismissedAt),
    steps,
    completedCount: steps.filter((step) => step.done).length,
    totalCount: steps.length,
    requiredLeft: steps.filter((step) => step.required && !step.done).length
  };
};

export const getRecentActivity = async (query: RecentActivityQuery) => {
  const [recentOrders, recentProducts, recentReviews, recentCoupons] = await Promise.all([
    OrderModel.find(notTestOrderFilter).sort({ createdAt: -1 }).limit(query.limit),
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
