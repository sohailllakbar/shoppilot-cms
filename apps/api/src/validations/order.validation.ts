import { z } from "zod";
import { paginationQuerySchema } from "../validators/common.validation.js";
import { comeBackReasons, orderStatuses, paymentMethods, paymentStatuses } from "../models/order.model.js";

const positiveNumber = (fieldName: string) =>
  z
    .number({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} must be a number`
    })
    .positive(`${fieldName} must be a positive number`);

const nonNegativeNumber = (fieldName: string) =>
  z
    .number({
      invalid_type_error: `${fieldName} must be a number`
    })
    .min(0, `${fieldName} cannot be negative`);

const selectedOptionSchema = z.object({
  optionId: z.string().trim().min(1).max(80),
  optionLabel: z.string().trim().min(1).max(80),
  valueId: z.string().trim().min(1).max(80),
  valueLabel: z.string().trim().min(1).max(80)
});

const orderItemSchema = z.object({
  product: z
    .string({
      required_error: "Product ID is required",
      invalid_type_error: "Product ID must be a string"
    })
    .regex(/^[a-f\d]{24}$/i, "Invalid product ID"),
  name: z
    .string({
      required_error: "Product name is required",
      invalid_type_error: "Product name must be a string"
    })
    .trim()
    .min(1, "Product name is required"),
  image: z.string().trim().url("Image must be a valid URL").or(z.literal("")).optional().default(""),
  price: positiveNumber("Price"),
  quantity: positiveNumber("Quantity"),
  total: positiveNumber("Item total").optional(),
  selectedOptions: z.array(selectedOptionSchema).max(12).optional().default([]),
  variantId: z.string().trim().max(120).optional().default(""),
  variantTitle: z.string().trim().max(180).optional().default(""),
  sku: z.string().trim().max(120).optional().default("")
});

export const createOrderSchema = z.object({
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
    items: z
      .array(orderItemSchema, {
        required_error: "Order items are required",
        invalid_type_error: "Order items must be an array"
      })
      .min(1, "Order must include at least one item"),
    deliveryFee: nonNegativeNumber("Delivery fee").optional().default(0),
    discount: nonNegativeNumber("Discount").optional().default(0),
    totalAmount: positiveNumber("Total amount").optional(),
    paymentMethod: z.enum(paymentMethods, {
      required_error: "Payment method is required",
      invalid_type_error: "Payment method is invalid"
    }),
    paymentStatus: z.enum(paymentStatuses).optional().default("unpaid"),
    status: z.enum(orderStatuses).optional().default("pending")
  })
});

export const listOrdersSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    status: z.enum(orderStatuses).optional(),
    // "outstanding" is every order still to be paid: unpaid or failed, and not cancelled.
    payment: z.enum(["outstanding", "says_paid", ...paymentStatuses]).optional()
  })
});

export const getOrderByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid order ID")
  })
});

const trackingSchema = z.object({
  courier: z.string().trim().max(80, "Courier name is too long").default(""),
  number: z.string().trim().max(80, "Tracking number is too long").default(""),
  // Customers click this, so only ordinary web links are accepted.
  url: z.string().trim().max(500, "Tracking link is too long").refine((url) => !url || (/^https?:\/\//i.test(url) && z.string().url().safeParse(url).success), "Tracking link must start with https://").default("")
});

export const trackOrderSchema = z.object({
  body: z.object({
    orderNumber: z.string({ required_error: "Order number is required" }).trim().min(1, "Order number is required").max(40),
    phone: z.string({ required_error: "Phone number is required" }).trim().min(1, "Phone number is required").max(40)
  })
});

// The reasons and types a shopper can choose; staff have more.
export const shopperReturnReasons = ["size_issue", "damaged_product", "wrong_product", "product_not_as_described", "quality_issue", "changed_mind", "other"] as const;

export const requestReturnSchema = z.object({
  body: trackOrderSchema.shape.body.extend({
    requestType: z.enum(["return", "exchange"], { required_error: "Please choose a refund or an exchange" }),
    reason: z.enum(shopperReturnReasons, { required_error: "Please choose a reason", invalid_type_error: "Please choose a reason" }),
    details: z.string().trim().max(1000, "Please use at most 1000 letters").optional().default(""),
    items: z.array(z.object({ index: z.number().int().min(0), quantity: z.number().int().min(1) })).min(1, "Please choose at least one item").max(100)
  }).refine((body) => body.requestType !== "exchange" || body.details.length > 0, {
    path: ["details"],
    message: "Please write which size or colour you would like instead"
  }).refine((body) => new Set(body.items.map((item) => item.index)).size === body.items.length, {
    path: ["items"],
    message: "Each item can be chosen only once"
  })
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid order ID")
  }),
  body: z.object({
    status: z.enum(orderStatuses, {
      required_error: "Order status is required",
      invalid_type_error: "Order status is invalid"
    }),
    tracking: trackingSchema.optional()
  })
});

export const markOrderPaidSchema = z.object({
  params: getOrderByIdSchema.shape.params,
  body: z.object({ paymentReference: z.string().trim().max(120, "Payment reference is too long").optional().default("") }).default({})
});

export const cameBackSchema = z.object({
  params: getOrderByIdSchema.shape.params,
  body: z.object({
    reason: z.enum(comeBackReasons, { required_error: "Why did it come back?" }),
    isSellable: z.boolean().optional().default(true)
  })
});

export const advanceSchema = z.object({
  params: getOrderByIdSchema.shape.params,
  body: z.object({
    amount: z.number({ required_error: "How much did they pay?", invalid_type_error: "How much did they pay?" }).positive("How much did they pay?").max(100_000_000),
    paymentReference: z.string().trim().max(120, "Payment reference is too long").optional().default("")
  })
});

export const sayPaidSchema = z.object({
  body: trackOrderSchema.shape.body.extend({
    reference: z.string({ required_error: "Please write the number of the transfer" }).trim().min(4, "Please write the whole number of the transfer").max(60, "This number is too long"),
    amount: z.number({ required_error: "How much did you send?", invalid_type_error: "How much did you send?" }).positive("How much did you send?").max(100_000_000),
    /** The number of the account it went to. */
    payTo: z.string().trim().max(60).optional().default("")
  })
});

export const askAdvanceSchema = z.object({
  params: getOrderByIdSchema.shape.params,
  body: z.object({ amount: advanceSchema.shape.body.shape.amount })
});

export type SayPaidInput = z.infer<typeof sayPaidSchema>["body"];
export type CameBackInput = z.infer<typeof cameBackSchema>["body"];
export type AdvanceInput = z.infer<typeof advanceSchema>["body"];
export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
export type ListOrdersQuery = z.infer<typeof listOrdersSchema>["query"];
export type TrackOrderInput = z.infer<typeof trackOrderSchema>["body"];
export type RequestReturnInput = z.infer<typeof requestReturnSchema>["body"];
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>["body"];
