import type { RequestHandler } from "express";
import {
  getDashboardOverview,
  getOrderAnalytics,
  getProductAnalytics,
  getRecentActivity,
  getSalesAnalytics
} from "../services/analytics.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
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
