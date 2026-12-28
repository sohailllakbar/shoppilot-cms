import { z } from "zod";
import { paymentHistoryActionTypes } from "../models/paymentHistory.model.js";
import { paymentMethods, paymentProviders, paymentStatuses } from "../models/paymentTransaction.model.js";
import { paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();

const paymentIdParams = z.object({ id: z.string().regex(objectIdRegex, "Invalid payment transaction ID") });

export const createPaymentSchema = z.object({
  body: z.object({
    transactionNumber: z.string().trim().optional(),
    transactionPrefix: z.string().trim().optional().default("PAY"),
    transactionDate: z.coerce.date().optional(),
    orderId: optionalObjectId("Invalid order ID"),
    invoiceId: optionalObjectId("Invalid invoice ID"),
    customerId: optionalObjectId("Invalid customer ID"),
    userId: optionalObjectId("Invalid user ID"),
    customerName: z.string({ required_error: "Customer name is required" }).trim().min(2, "Customer name must be at least 2 characters"),
    customerEmail: z.string({ required_error: "Valid customer email is required" }).trim().email("Valid customer email is required").transform((email) => email.toLowerCase()),
    customerPhone: z.string().trim().optional().default(""),
    amount: z.number({ required_error: "Payment amount is required" }).positive("Payment amount must be greater than 0"),
    currency: z.string().trim().optional().default("PKR"),
    paymentMethod: z.enum(paymentMethods, { required_error: "Payment method is required" }),
    paymentProvider: z.enum(paymentProviders).optional().default("manual"),
    paymentStatus: z.enum(paymentStatuses).optional().default("pending"),
    paymentReference: z.string().trim().optional().default(""),
    gatewayTransactionId: z.string().trim().optional().default(""),
    refundedAmount: z.number().min(0).optional().default(0),
    refundReference: z.string().trim().optional().default(""),
    notes: z.string().trim().optional().default(""),
    internalNotes: z.string().trim().optional().default(""),
    metadata: z.record(z.unknown()).optional().default({})
  }).refine((body) => body.refundedAmount <= body.amount, {
    path: ["refundedAmount"],
    message: "Refunded amount cannot exceed payment amount"
  })
});

export const listPaymentsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    folder: z.enum(["check", "received", "returned", "failed"]).optional(),
    paymentStatus: z.enum(paymentStatuses).optional(),
    paymentMethod: z.enum(paymentMethods).optional(),
    paymentProvider: z.enum(paymentProviders).optional(),
    customerEmail: z.string().trim().email("Customer email must be valid").transform((email) => email.toLowerCase()).optional(),
    orderId: z.string().trim().regex(objectIdRegex, "Invalid order ID").optional(),
    invoiceId: z.string().trim().regex(objectIdRegex, "Invalid invoice ID").optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    minAmount: z.coerce.number().min(0).optional(),
    maxAmount: z.coerce.number().min(0).optional(),
    search: z.string().trim().optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "transactionDate", "amount"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  }).refine((query) => !query.maxAmount || !query.minAmount || query.maxAmount >= query.minAmount, {
    path: ["maxAmount"],
    message: "Max amount must be greater than min amount"
  })
});

export const paymentIdSchema = z.object({ params: paymentIdParams });
export const paymentOrderSchema = z.object({ params: z.object({ orderId: z.string().regex(objectIdRegex, "Invalid order ID") }) });
export const paymentInvoiceSchema = z.object({ params: z.object({ invoiceId: z.string().regex(objectIdRegex, "Invalid invoice ID") }) });

export const updatePaymentSchema = z.object({
  params: paymentIdParams,
  body: z.object({
    customerPhone: z.string().trim().optional(),
    paymentReference: z.string().trim().optional(),
    gatewayTransactionId: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    internalNotes: z.string().trim().optional(),
    metadata: z.record(z.unknown()).optional()
  }).refine((body) => Object.keys(body).length > 0, { message: "At least one payment field is required" })
});

export const updatePaymentStatusSchema = z.object({
  params: paymentIdParams,
  body: z.object({
    paymentStatus: z.enum(paymentStatuses, { required_error: "Payment status is required" }),
    force: z.boolean().optional().default(false),
    reason: z.string().trim().optional().default(""),
    note: z.string().trim().optional().default("")
  })
});

export const markPaymentPaidSchema = z.object({
  params: paymentIdParams,
  body: z.object({
    paymentReference: z.string().trim().optional().default(""),
    note: z.string().trim().optional().default("")
  })
});

export const markPaymentFailedSchema = z.object({
  params: paymentIdParams,
  body: z.object({
    failureReason: z.string({ required_error: "Failure reason is required" }).trim().min(1, "Failure reason is required"),
    note: z.string().trim().optional().default("")
  })
});

export const markPaymentRefundedSchema = z.object({
  params: paymentIdParams,
  body: z.object({
    refundedAmount: z.number({ required_error: "Refunded amount is required" }).positive("Refunded amount must be greater than 0"),
    refundReference: z.string().trim().optional().default(""),
    note: z.string().trim().optional().default("")
  })
});

export const paymentSummarySchema = z.object({
  query: z.object({
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional()
  })
});

export const paymentHistorySchema = z.object({
  params: paymentIdParams,
  query: z.object({
    ...paginationQuerySchema
  })
});

export const deletePaymentSchema = z.object({
  params: paymentIdParams,
  query: z.object({
    force: z.enum(["true", "false"]).transform((value) => value === "true").optional()
  })
});

export const paymentHistoryActionSchema = z.enum(paymentHistoryActionTypes);

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>["body"];
export type ListPaymentsQuery = z.infer<typeof listPaymentsSchema>["query"];
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>["body"];
export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusSchema>["body"];
export type MarkPaymentPaidInput = z.infer<typeof markPaymentPaidSchema>["body"];
export type MarkPaymentFailedInput = z.infer<typeof markPaymentFailedSchema>["body"];
export type MarkPaymentRefundedInput = z.infer<typeof markPaymentRefundedSchema>["body"];
export type PaymentSummaryQuery = z.infer<typeof paymentSummarySchema>["query"];
export type PaymentHistoryQuery = z.infer<typeof paymentHistorySchema>["query"];
export type DeletePaymentQuery = z.infer<typeof deletePaymentSchema>["query"];
