import { z } from "zod";
import { paymentMethods } from "../models/order.model.js";

const couponCodeSchema = z
  .string({
    invalid_type_error: "Coupon code must be a string"
  })
  .trim()
  .min(1, "Coupon code is required")
  .transform((code) => code.toUpperCase())
  .optional();

const deliveryFeeSchema = z
  .number({
    invalid_type_error: "Delivery fee must be a number"
  })
  .min(0, "Delivery fee cannot be negative")
  .optional()
  .default(0);

export const checkoutSummarySchema = z.object({
  body: z.object({
    couponCode: couponCodeSchema,
    deliveryFee: deliveryFeeSchema
  })
});

export const checkoutSchema = z.object({
  body: z.object({
    customerName: z
      .string({
        required_error: "Customer name is required",
        invalid_type_error: "Customer name must be a string"
      })
      .trim()
      .min(1, "Customer name is required"),
    customerEmail: z
      .string({
        required_error: "Customer email is required",
        invalid_type_error: "Customer email must be a string"
      })
      .trim()
      .email("Customer email must be a valid email")
      .toLowerCase(),
    customerPhone: z
      .string({
        required_error: "Customer phone is required",
        invalid_type_error: "Customer phone must be a string"
      })
      .trim()
      .min(1, "Customer phone is required"),
    shippingAddress: z
      .string({
        required_error: "Shipping address is required",
        invalid_type_error: "Shipping address must be a string"
      })
      .trim()
      .min(1, "Shipping address is required"),
    couponCode: couponCodeSchema,
    deliveryFee: deliveryFeeSchema,
    paymentMethod: z.enum(paymentMethods, {
      required_error: "Payment method is required",
      invalid_type_error: "Payment method is invalid"
    })
  })
});

export type CheckoutInput = z.infer<typeof checkoutSchema>["body"];
export type CheckoutSummaryInput = z.infer<typeof checkoutSummarySchema>["body"];
