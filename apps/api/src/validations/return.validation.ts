import { z } from "zod";
import { returnItemConditions, returnReasons, returnRefundMethods, returnRefundStatuses, returnItemStatuses, returnRequestStatuses, returnRequestTypes } from "../models/returnRequest.model.js";
import { paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();

const attachmentSchema = z.object({
  url: z.string({ required_error: "Attachment URL is required" }).trim().url("Attachment URL must be valid"),
  publicId: z.string().trim().optional().default(""),
  fileType: z.string().trim().optional().default(""),
  fileName: z.string().trim().optional().default("")
});

const itemSchema = z.object({
  productId: optionalObjectId("Invalid product ID"),
  variantId: z.string().trim().optional().default(""),
  name: z.string({ required_error: "Item name is required" }).trim().min(1),
  sku: z.string().trim().optional().default(""),
  quantity: z.number({ required_error: "Item quantity is required" }).min(1),
  unitPrice: z.number().min(0).optional().default(0),
  total: z.number().min(0).optional(),
  reason: z.string().trim().optional().default(""),
  condition: z.enum(returnItemConditions).optional().default("unknown"),
  requestedRefundAmount: z.number().min(0).optional().default(0),
  approvedRefundAmount: z.number().min(0).optional().default(0),
  snapshot: z.record(z.unknown()).optional().default({})
});

export const createReturnRequestSchema = z.object({
  body: z.object({
    requestNumber: z.string().trim().optional(),
    requestPrefix: z.string().trim().optional().default("RET"),
    orderId: optionalObjectId("Invalid order ID"),
    invoiceId: optionalObjectId("Invalid invoice ID"),
    customerId: optionalObjectId("Invalid customer ID"),
    userId: optionalObjectId("Invalid user ID"),
    customerName: z.string({ required_error: "Customer name is required" }).trim().min(2),
    customerEmail: z.string({ required_error: "Valid customer email is required" }).trim().email("Valid customer email is required").transform((email) => email.toLowerCase()),
    customerPhone: z.string().trim().optional().default(""),
    requestType: z.enum(returnRequestTypes, { required_error: "Request type is required" }),
    reason: z.enum(returnReasons, { required_error: "Reason is required" }),
    reasonDetails: z.string().trim().max(1000).optional().default(""),
    items: z.array(itemSchema).min(1, "At least one return item is required"),
    orderTotal: z.number().min(0).optional().default(0),
    requestedRefundAmount: z.number({ required_error: "Requested refund amount is required" }).min(0),
    currency: z.string().trim().optional().default("PKR"),
    refundMethod: z.enum(returnRefundMethods).nullable().optional().default(null),
    attachments: z.array(attachmentSchema).optional().default([]),
    customerNotes: z.string().trim().optional().default("")
  }).refine((body) => !body.orderTotal || body.requestedRefundAmount <= body.orderTotal, {
    path: ["requestedRefundAmount"],
    message: "Requested refund amount cannot exceed order total"
  })
});

export const listReturnRequestsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    requestType: z.enum(returnRequestTypes).optional(),
    folder: z.enum(["open", "waiting", "finished"]).optional(),
    requestStatus: z.enum(returnRequestStatuses).optional(),
    refundStatus: z.enum(returnRefundStatuses).optional(),
    returnStatus: z.enum(returnItemStatuses).optional(),
    reason: z.enum(returnReasons).optional(),
    customerEmail: z.string().trim().email("Customer email must be valid").optional(),
    orderId: z.string().trim().regex(objectIdRegex, "Invalid order ID").optional(),
    invoiceId: z.string().trim().regex(objectIdRegex, "Invalid invoice ID").optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    minAmount: z.coerce.number().min(0).optional(),
    maxAmount: z.coerce.number().min(0).optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "requestDate", "requestedRefundAmount"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  }).refine((query) => !query.maxAmount || !query.minAmount || query.maxAmount >= query.minAmount, {
    path: ["maxAmount"],
    message: "Max amount must be greater than min amount"
  })
});

export const returnRequestIdSchema = z.object({ params: z.object({ id: z.string().regex(objectIdRegex, "Invalid return/refund request ID") }) });
export const returnRequestOrderSchema = z.object({ params: z.object({ orderId: z.string().regex(objectIdRegex, "Invalid order ID") }) });
export const returnRequestCustomerSchema = z.object({ params: z.object({ email: z.string().trim().email("Customer email must be valid") }) });

export const updateReturnRequestSchema = z.object({
  params: returnRequestIdSchema.shape.params,
  body: z.object({
    customerPhone: z.string().trim().optional(),
    reasonDetails: z.string().trim().max(1000).optional(),
    attachments: z.array(attachmentSchema).optional(),
    customerNotes: z.string().trim().optional(),
    adminNotes: z.string().trim().optional(),
    refundMethod: z.enum(returnRefundMethods).nullable().optional()
  }).refine((body) => Object.keys(body).length > 0, { message: "At least one return/refund field is required" })
});

export const updateReturnRequestStatusSchema = z.object({ params: returnRequestIdSchema.shape.params, body: z.object({ requestStatus: z.enum(returnRequestStatuses, { required_error: "Request status is required" }), reason: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const approveReturnRequestSchema = z.object({ params: returnRequestIdSchema.shape.params, body: z.object({ approvedRefundAmount: z.number({ required_error: "Approved refund amount is required" }).min(0), adminNotes: z.string().trim().optional().default(""), refundMethod: z.enum(returnRefundMethods).nullable().optional(), restockAllowed: z.boolean().optional().default(false), note: z.string().trim().optional().default("") }) });
export const rejectReturnRequestSchema = z.object({ params: returnRequestIdSchema.shape.params, body: z.object({ rejectionReason: z.string({ required_error: "Rejection reason is required" }).trim().min(1, "Rejection reason is required"), adminNotes: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const markReturnReceivedSchema = z.object({ params: returnRequestIdSchema.shape.params, body: z.object({ itemCondition: z.enum(returnItemConditions, { required_error: "Item condition is required" }), restockAllowed: z.boolean().optional().default(false), adminNotes: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const markReturnRefundedSchema = z.object({ params: returnRequestIdSchema.shape.params, body: z.object({ refundedAmount: z.number({ required_error: "Refunded amount is required" }).positive("Refunded amount must be positive"), refundMethod: z.enum(returnRefundMethods).nullable().optional(), refundReference: z.string().trim().optional().default(""), adminNotes: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const returnRequestSummarySchema = z.object({ query: z.object({ dateFrom: z.coerce.date().optional(), dateTo: z.coerce.date().optional() }) });
export const deleteReturnRequestSchema = z.object({ params: returnRequestIdSchema.shape.params, query: z.object({ force: z.enum(["true", "false"]).transform((value) => value === "true").optional() }) });

export type CreateReturnRequestInput = z.infer<typeof createReturnRequestSchema>["body"];
export type ListReturnRequestsQuery = z.infer<typeof listReturnRequestsSchema>["query"];
export type UpdateReturnRequestInput = z.infer<typeof updateReturnRequestSchema>["body"];
export type UpdateReturnRequestStatusInput = z.infer<typeof updateReturnRequestStatusSchema>["body"];
export type ApproveReturnRequestInput = z.infer<typeof approveReturnRequestSchema>["body"];
export type RejectReturnRequestInput = z.infer<typeof rejectReturnRequestSchema>["body"];
export type MarkReturnReceivedInput = z.infer<typeof markReturnReceivedSchema>["body"];
export type MarkReturnRefundedInput = z.infer<typeof markReturnRefundedSchema>["body"];
export type DeleteReturnRequestQuery = z.infer<typeof deleteReturnRequestSchema>["query"];
