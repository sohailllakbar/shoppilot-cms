import { z } from "zod";
import { invoicePaymentMethods, invoicePaymentStatuses, invoiceStatuses } from "../models/invoice.model.js";
import { paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();

const addressSchema = z.object({
  fullName: z.string({ required_error: "Full name is required" }).trim().min(1),
  phone: z.string().trim().optional().default(""),
  addressLine1: z.string({ required_error: "Address line 1 is required" }).trim().min(1),
  addressLine2: z.string().trim().optional().default(""),
  city: z.string({ required_error: "City is required" }).trim().min(1),
  province: z.string().trim().optional().default(""),
  postalCode: z.string().trim().optional().default(""),
  country: z.string({ required_error: "Country is required" }).trim().min(1)
});

const itemSchema = z.object({
  productId: optionalObjectId("Invalid product ID"),
  name: z.string({ required_error: "Item name is required" }).trim().min(1),
  sku: z.string().trim().optional().default(""),
  quantity: z.number({ required_error: "Item quantity is required" }).min(1),
  unitPrice: z.number({ required_error: "Item unit price is required" }).min(0),
  discountAmount: z.number().min(0).optional().default(0),
  taxAmount: z.number().min(0).optional().default(0),
  total: z.number().min(0).optional(),
  snapshot: z.record(z.unknown()).optional().default({})
});

export const createInvoiceSchema = z.object({
  body: z.object({
    invoiceNumber: z.string().trim().optional(),
    invoicePrefix: z.string().trim().optional().default("INV"),
    invoiceDate: z.coerce.date().optional().default(() => new Date()),
    dueDate: z.coerce.date().nullable().optional().default(null),
    orderId: optionalObjectId("Invalid order ID"),
    customerId: optionalObjectId("Invalid customer ID"),
    userId: optionalObjectId("Invalid user ID"),
    customerName: z.string({ required_error: "Customer name is required" }).trim().min(2),
    customerEmail: z.string({ required_error: "Valid customer email is required" }).trim().email("Valid customer email is required").transform((email) => email.toLowerCase()),
    customerPhone: z.string().trim().optional().default(""),
    billingAddress: addressSchema,
    shippingAddress: addressSchema.nullable().optional().default(null),
    items: z.array(itemSchema).min(1, "At least one invoice item is required"),
    subtotal: z.number().min(0).optional(),
    discountAmount: z.number().min(0).optional().default(0),
    discountLines: z.array(z.object({ label: z.string().trim().min(1).max(200), amount: z.number().min(0) })).max(30).optional().default([]),
    shippingFee: z.number().min(0).optional().default(0),
    taxAmount: z.number().min(0).optional().default(0),
    serviceFee: z.number().min(0).optional().default(0),
    totalFees: z.number().min(0).optional().default(0),
    amountPaid: z.number().min(0).optional().default(0),
    currency: z.string().trim().optional().default("PKR"),
    taxBreakdown: z.array(z.unknown()).optional().default([]),
    shippingSnapshot: z.record(z.unknown()).optional().default({}),
    paymentStatus: z.enum(invoicePaymentStatuses).optional().default("unpaid"),
    paymentMethod: z.enum(invoicePaymentMethods).nullable().optional().default(null),
    paymentReference: z.string().trim().optional().default(""),
    invoiceStatus: z.enum(invoiceStatuses).optional().default("issued"),
    notes: z.string().trim().optional().default(""),
    termsAndConditions: z.string().trim().optional().default(""),
    internalNotes: z.string().trim().optional().default("")
  }).refine((body) => !body.dueDate || body.dueDate >= body.invoiceDate, { path: ["dueDate"], message: "Due date must be after invoice date" })
});

export const listInvoicesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    folder: z.enum(["unpaid", "paid", "cancelled"]).optional(),
    invoiceStatus: z.enum(invoiceStatuses).optional(),
    paymentStatus: z.enum(invoicePaymentStatuses).optional(),
    paymentMethod: z.enum(invoicePaymentMethods).optional(),
    customerEmail: z.string().trim().email("Customer email must be valid").optional(),
    orderId: z.string().trim().regex(objectIdRegex, "Invalid order ID").optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    minAmount: z.coerce.number().min(0).optional(),
    maxAmount: z.coerce.number().min(0).optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "invoiceDate", "dueDate", "grandTotal"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  }).refine((query) => !query.maxAmount || !query.minAmount || query.maxAmount >= query.minAmount, { path: ["maxAmount"], message: "Max amount must be greater than min amount" })
});

export const invoiceIdSchema = z.object({ params: z.object({ id: z.string().regex(objectIdRegex, "Invalid invoice ID") }) });
export const invoiceNumberSchema = z.object({ params: z.object({ invoiceNumber: z.string().trim().min(1, "Invoice number is required") }) });
export const invoiceOrderSchema = z.object({ params: z.object({ orderId: z.string().regex(objectIdRegex, "Invalid order ID") }) });

export const updateInvoiceSchema = z.object({
  params: invoiceIdSchema.shape.params,
  body: z.object({
    customerName: z.string().trim().min(2).optional(),
    customerEmail: z.string().trim().email("Valid customer email is required").transform((email) => email.toLowerCase()).optional(),
    customerPhone: z.string().trim().optional(),
    billingAddress: addressSchema.optional(),
    shippingAddress: addressSchema.nullable().optional(),
    notes: z.string().trim().optional(),
    termsAndConditions: z.string().trim().optional(),
    internalNotes: z.string().trim().optional(),
    dueDate: z.coerce.date().nullable().optional(),
    paymentReference: z.string().trim().optional(),
    pdfUrl: z.string().trim().url("PDF URL must be valid").or(z.literal("")).optional(),
    pdfPublicId: z.string().trim().optional()
  }).refine((body) => Object.keys(body).length > 0, { message: "At least one invoice field is required" })
});

export const updateInvoiceStatusSchema = z.object({ params: invoiceIdSchema.shape.params, body: z.object({ invoiceStatus: z.enum(invoiceStatuses, { required_error: "Invoice status is required" }), reason: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const markInvoicePaidSchema = z.object({ params: invoiceIdSchema.shape.params, body: z.object({ amountPaid: z.number({ required_error: "Amount paid is required" }).positive("Amount paid must be positive"), paymentMethod: z.enum(invoicePaymentMethods).optional(), paymentReference: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const markInvoiceUnpaidSchema = z.object({ params: invoiceIdSchema.shape.params, body: z.object({ reason: z.string().trim().optional().default(""), note: z.string().trim().optional().default("") }) });
export const cancelInvoiceSchema = z.object({ params: invoiceIdSchema.shape.params, body: z.object({ cancellationReason: z.string({ required_error: "Cancellation reason is required" }).trim().min(1, "Cancellation reason is required"), note: z.string().trim().optional().default("") }) });
export const deleteInvoiceSchema = z.object({ params: invoiceIdSchema.shape.params, query: z.object({ force: z.enum(["true", "false"]).transform((value) => value === "true").optional() }) });
export const invoiceSummarySchema = z.object({ query: z.object({ dateFrom: z.coerce.date().optional(), dateTo: z.coerce.date().optional() }) });

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>["body"];
export type ListInvoicesQuery = z.infer<typeof listInvoicesSchema>["query"];
export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>["body"];
export type UpdateInvoiceStatusInput = z.infer<typeof updateInvoiceStatusSchema>["body"];
export type MarkInvoicePaidInput = z.infer<typeof markInvoicePaidSchema>["body"];
export type MarkInvoiceUnpaidInput = z.infer<typeof markInvoiceUnpaidSchema>["body"];
export type CancelInvoiceInput = z.infer<typeof cancelInvoiceSchema>["body"];
export type DeleteInvoiceQuery = z.infer<typeof deleteInvoiceSchema>["query"];
