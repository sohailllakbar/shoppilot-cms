import { z } from "zod";
import { waysToPay } from "../models/order.model.js";
import { maxCardLetters } from "../utils/gift.js";
import { addressParts } from "./address.validation.js";
import { giftCodesSchema } from "./giftCard.validation.js";

const couponCodeSchema = z
  .string({
    invalid_type_error: "Coupon code must be a string"
  })
  .trim()
  .min(1, "Coupon code is required")
  .transform((code) => code.toUpperCase())
  .optional();

const citySchema = z.string({ invalid_type_error: "City must be a string" }).trim().max(100, "City cannot be more than 100 characters").optional();

const giftSchema = z
  .object({ wrap: z.boolean().optional().default(false), message: z.string({ invalid_type_error: "The card must be text" }).max(maxCardLetters, `The card has room for ${maxCardLetters} letters`).optional().default("") })
  .nullable()
  .optional();

/** Ignored: the server works the fee out itself. Still accepted from older clients. */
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
    giftCodes: giftCodesSchema,
    gift: giftSchema,
    country: addressParts.country,
    region: addressParts.region,
    city: citySchema,
    paymentMethod: z.enum(waysToPay, { invalid_type_error: "Payment method is invalid" }).optional(),
    // Only to know whether it is a first order. They may still be half typed.
    customerEmail: z.string().trim().toLowerCase().max(200).optional(),
    customerPhone: z.string().trim().max(40).optional(),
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
    city: citySchema,
    ...addressParts,
    /** Somebody with an account wants to find this address there the next time. */
    keepAddress: z.boolean().optional(),
    deliveryNote: z.string({ invalid_type_error: "Delivery note must be a string" }).trim().max(300, "Delivery note cannot be more than 300 characters").optional(),
    couponCode: couponCodeSchema,
    giftCodes: giftCodesSchema,
    gift: giftSchema,
    expectedTotal: z.number({ invalid_type_error: "Expected total must be a number" }).min(0).optional(),
    /** What gift cards leave to pay, as the shopper saw it. */
    expectedToPay: z.number({ invalid_type_error: "Expected amount must be a number" }).min(0).optional(),
    deliveryFee: deliveryFeeSchema,
    paymentMethod: z.enum(waysToPay, {
      required_error: "Payment method is required",
      invalid_type_error: "Payment method is invalid"
    })
  })
});

export type CheckoutInput = z.infer<typeof checkoutSchema>["body"];
export type CheckoutSummaryInput = z.infer<typeof checkoutSummarySchema>["body"];
