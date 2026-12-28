import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const invoiceStatuses = ["draft", "issued", "sent", "paid", "partially_paid", "overdue", "cancelled", "refunded", "void"] as const;
export const invoicePaymentStatuses = ["unpaid", "pending", "paid", "partially_paid", "refunded", "failed", "cancelled"] as const;
export const invoicePaymentMethods = ["cod", "online", "card", "bank_transfer", "wallet", "cash", "other"] as const;

const invoiceAddressSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, default: "", trim: true },
    // Both can be part of addressLine1: an order keeps its address as one text.
    city: { type: String, default: "", trim: true },
    province: { type: String, default: "", trim: true },
    postalCode: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const invoiceItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    name: { type: String, required: true, trim: true },
    sku: { type: String, default: "", trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    snapshot: { type: Schema.Types.Mixed, default: {} }
  },
  { _id: false }
);

const invoiceSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true, index: true },
    invoicePrefix: { type: String, default: "INV", trim: true },
    invoiceDate: { type: Date, default: Date.now, index: true },
    dueDate: { type: Date, default: null, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    customerPhone: { type: String, default: "", trim: true, index: true },
    billingAddress: { type: invoiceAddressSchema, required: true },
    shippingAddress: { type: invoiceAddressSchema, default: null },
    items: { type: [invoiceItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    /** The reasons for the discount, as on the order. */
    discountLines: { type: [new Schema({ label: { type: String, required: true }, amount: { type: Number, required: true, min: 0 } }, { _id: false })], default: [] },
    shippingFee: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    totalFees: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    amountDue: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR", trim: true },
    taxBreakdown: { type: [Schema.Types.Mixed], default: [] },
    shippingSnapshot: { type: Schema.Types.Mixed, default: {} },
    paymentStatus: { type: String, enum: invoicePaymentStatuses, default: "unpaid", index: true },
    paymentMethod: { type: String, enum: invoicePaymentMethods, default: null, index: true },
    paymentReference: { type: String, default: "", trim: true },
    paidAt: { type: Date, default: null },
    invoiceStatus: { type: String, enum: invoiceStatuses, default: "issued", index: true },
    isCancelled: { type: Boolean, default: false },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    termsAndConditions: { type: String, default: "", trim: true },
    internalNotes: { type: String, default: "", trim: true },
    pdfUrl: { type: String, default: "", trim: true },
    pdfPublicId: { type: String, default: "", trim: true },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

invoiceSchema.index({ invoiceStatus: 1, paymentStatus: 1 });
invoiceSchema.index({ customerEmail: 1, createdAt: -1 });
invoiceSchema.index({ orderId: 1, createdAt: -1 });
invoiceSchema.index({ createdAt: -1 });
invoiceSchema.index({ invoiceNumber: "text", customerName: "text", customerEmail: "text", customerPhone: "text", paymentReference: "text", notes: "text", internalNotes: "text" });
invoiceSchema.index({ storeId: 1, invoiceNumber: 1 }, { unique: true });

invoiceSchema.plugin(tenantScopePlugin);

export type Invoice = InferSchemaType<typeof invoiceSchema> & { _id: Types.ObjectId };
export const InvoiceModel = model("Invoice", invoiceSchema);
