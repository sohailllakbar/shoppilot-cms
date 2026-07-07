import { z } from "zod";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";
import { couponDiscountTypes } from "../models/coupon.model.js";

const nullablePositiveNumber = (fieldName: string) =>
  z
    .number({
      invalid_type_error: `${fieldName} must be a number`
    })
    .positive(`${fieldName} must be a positive number`)
    .nullable()
    .optional()
    .default(null);

const couponBodySchema = z.object({
  code: z
    .string({
      required_error: "Coupon code is required",
      invalid_type_error: "Coupon code must be a string"
    })
    .trim()
    .min(1, "Coupon code is required")
    .transform((code) => code.toUpperCase()),
  title: z
    .string({
      required_error: "Coupon title is required",
      invalid_type_error: "Coupon title must be a string"
    })
    .trim()
    .min(1, "Coupon title is required"),
  description: z.string().trim().optional().default(""),
  discountType: z.enum(couponDiscountTypes, {
    required_error: "Discount type is required",
    invalid_type_error: "Discount type is invalid"
  }),
  discountValue: z
    .number({
      required_error: "Discount value is required",
      invalid_type_error: "Discount value must be a number"
    })
    .positive("Discount value must be a positive number"),
  minimumOrderAmount: z.number().min(0, "Minimum order amount cannot be negative").optional().default(0),
  maximumDiscountAmount: nullablePositiveNumber("Maximum discount amount"),
  usageLimit: z.number().int().positive("Usage limit must be a positive number").nullable().optional().default(null),
  startDate: z.coerce.date().nullable().optional().default(null),
  endDate: z.coerce.date().nullable().optional().default(null),
  isActive: z.boolean().optional().default(true)
});

const createCouponBodySchema = couponBodySchema
  .refine((body) => body.discountType !== "percentage" || body.discountValue <= 100, {
    path: ["discountValue"],
    message: "Percentage discount cannot be greater than 100"
  })
  .refine((body) => !body.startDate || !body.endDate || body.startDate <= body.endDate, {
    path: ["endDate"],
    message: "End date must be after start date"
  });

const updateCouponBodySchema = couponBodySchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one coupon field is required"
  })
  .refine(
    (body) =>
      body.discountType !== "percentage" ||
      typeof body.discountValue !== "number" ||
      body.discountValue <= 100,
    {
      path: ["discountValue"],
      message: "Percentage discount cannot be greater than 100"
    }
  )
  .refine((body) => !body.startDate || !body.endDate || body.startDate <= body.endDate, {
    path: ["endDate"],
    message: "End date must be after start date"
  });

export const createCouponSchema = z.object({
  body: createCouponBodySchema
});

export const listCouponsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    isActive: booleanQuerySchema
  })
});

export const getCouponByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid coupon ID")
  })
});

export const updateCouponSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid coupon ID")
  }),
  body: updateCouponBodySchema
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z
      .string({
        required_error: "Coupon code is required",
        invalid_type_error: "Coupon code must be a string"
      })
      .trim()
      .min(1, "Coupon code is required")
      .transform((code) => code.toUpperCase()),
    orderAmount: z
      .number({
        required_error: "Order amount is required",
        invalid_type_error: "Order amount must be a number"
      })
      .positive("Order amount must be a positive number")
  })
});

export type CreateCouponInput = z.infer<typeof createCouponSchema>["body"];
export type ListCouponsQuery = z.infer<typeof listCouponsSchema>["query"];
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>["body"];
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>["body"];
