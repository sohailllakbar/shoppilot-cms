import { Router } from "express";
import {
  analyticsKpisController,
  analyticsTrendController,
  customerOverviewController,
  dashboardOverviewController,
  onboardingStatusController,
  orderAnalyticsController,
  productAnalyticsController,
  recentActivityController,
  salesAnalyticsController
} from "../controllers/analytics.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  analyticsKpisSchema,
  analyticsTrendSchema,
  productAnalyticsSchema,
  recentActivitySchema,
  salesAnalyticsSchema
} from "../validations/analytics.validation.js";

export const analyticsRoutes = Router();

// Every route below is read-only (analytics has no "manage" action at all —
// see permissions.ts) and every one of them is gated the same way, so one
// router-level check covers the whole module. Staff doesn't get analytics
// access per the spec (dashboard/revenue visibility isn't part of "order
// fulfillment and customer support"); Viewer does, read-only, same as everyone else here.
analyticsRoutes.use(authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("analytics", "view"));

analyticsRoutes.get("/overview", dashboardOverviewController);
analyticsRoutes.get("/kpis", validate(analyticsKpisSchema), analyticsKpisController);
analyticsRoutes.get("/trend", validate(analyticsTrendSchema), analyticsTrendController);
analyticsRoutes.get("/sales", validate(salesAnalyticsSchema), salesAnalyticsController);
analyticsRoutes.get("/orders", orderAnalyticsController);
analyticsRoutes.get("/products", validate(productAnalyticsSchema), productAnalyticsController);
analyticsRoutes.get("/recent-activity", validate(recentActivitySchema), recentActivityController);
analyticsRoutes.get("/customers", customerOverviewController);
analyticsRoutes.get("/onboarding", onboardingStatusController);
