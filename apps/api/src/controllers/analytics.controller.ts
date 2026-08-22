import type { RequestHandler } from "express";
import {
  getAnalyticsKpis,
  getAnalyticsTrend,
  getCustomerOverview,
  getDashboardOverview,
  getOnboardingStatus,
  getOrderAnalytics,
  getProductAnalytics,
  getRecentActivity,
  getSalesAnalytics
} from "../services/analytics.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  AnalyticsKpisQuery,
  AnalyticsTrendQuery,
  ProductAnalyticsQuery,
  RecentActivityQuery,
  SalesAnalyticsQuery
} from "../validations/analytics.validation.js";

export const dashboardOverviewController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getDashboardOverview();

    sendSuccess(res, 200, "Dashboard overview fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const analyticsKpisController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getAnalyticsKpis(req.query as unknown as AnalyticsKpisQuery);

    sendSuccess(res, 200, "Analytics KPIs fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const analyticsTrendController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getAnalyticsTrend(req.query as unknown as AnalyticsTrendQuery);

    sendSuccess(res, 200, "Analytics trend fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const salesAnalyticsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getSalesAnalytics(req.query as unknown as SalesAnalyticsQuery);

    sendSuccess(res, 200, "Sales analytics fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const orderAnalyticsController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getOrderAnalytics();

    sendSuccess(res, 200, "Order analytics fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const productAnalyticsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getProductAnalytics(req.query as unknown as ProductAnalyticsQuery);

    sendSuccess(res, 200, "Product analytics fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const recentActivityController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getRecentActivity(req.query as unknown as RecentActivityQuery);

    sendSuccess(res, 200, "Recent activity fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const customerOverviewController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getCustomerOverview();

    sendSuccess(res, 200, "Customer overview fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const onboardingStatusController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getOnboardingStatus();

    sendSuccess(res, 200, "Onboarding status fetched successfully", result);
  } catch (error) {
    next(error);
  }
};
