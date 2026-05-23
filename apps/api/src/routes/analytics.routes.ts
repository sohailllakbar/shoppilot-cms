import { Router } from "express";
import {
  dashboardOverviewController,
  orderAnalyticsController,
  productAnalyticsController,
  recentActivityController,
  salesAnalyticsController
} from "../controllers/analytics.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  productAnalyticsSchema,
  recentActivitySchema,
  salesAnalyticsSchema
} from "../validations/analytics.validation.js";

export const analyticsRoutes = Router();

analyticsRoutes.use(authenticate, authorizeRoles("super_admin", "store_admin"));

analyticsRoutes.get("/overview", dashboardOverviewController);
analyticsRoutes.get("/sales", validate(salesAnalyticsSchema), salesAnalyticsController);
analyticsRoutes.get("/orders", orderAnalyticsController);
analyticsRoutes.get("/products", validate(productAnalyticsSchema), productAnalyticsController);
analyticsRoutes.get("/recent-activity", validate(recentActivitySchema), recentActivityController);
