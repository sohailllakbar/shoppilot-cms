import { z } from "zod";

export const salesAnalyticsSchema = z.object({
  query: z.object({
    period: z
      .enum(["daily", "weekly", "monthly", "yearly"], {
        invalid_type_error: "Period must be daily, weekly, monthly, or yearly"
      })
      .optional()
      .default("monthly"),
    year: z.coerce
      .number()
      .int("Year must be a whole number")
      .min(2000, "Year must be 2000 or later")
      .max(2100, "Year must be 2100 or earlier")
      .optional()
      .default(new Date().getFullYear()),
    month: z.coerce
      .number()
      .int("Month must be a whole number")
      .min(1, "Month must be between 1 and 12")
      .max(12, "Month must be between 1 and 12")
      .optional()
      .default(new Date().getMonth() + 1)
  })
});

export const productAnalyticsSchema = z.object({
  query: z.object({
    lowStockThreshold: z.coerce
      .number()
      .int("Low stock threshold must be a whole number")
      .positive("Low stock threshold must be a positive number")
      .optional()
      .default(5)
  })
});

export const recentActivitySchema = z.object({
  query: z.object({
    limit: z.coerce
      .number()
      .int("Limit must be a whole number")
      .positive("Limit must be a positive number")
      .max(50, "Limit cannot be greater than 50")
      .optional()
      .default(5)
  })
});

export type ProductAnalyticsQuery = z.infer<typeof productAnalyticsSchema>["query"];
export type RecentActivityQuery = z.infer<typeof recentActivitySchema>["query"];
export type SalesAnalyticsQuery = z.infer<typeof salesAnalyticsSchema>["query"];
