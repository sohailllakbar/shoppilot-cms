import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const returnRequestTypes = ["return", "refund", "exchange", "cancellation_refund", "damaged_item", "wrong_item", "missing_item", "partial_refund", "other"] as const;
export const returnRequestStatuses = ["pending", "under_review", "approved", "rejected", "item_received", "refund_processing", "refunded", "completed", "cancelled", "closed"] as const;
export const returnRefundStatuses = ["not_required", "pending", "approved", "processing", "refunded", "partially_refunded", "failed", "rejected", "cancelled"] as const;
export const returnItemStatuses = ["not_required", "pending", "awaiting_item", "item_received", "inspected", "restocked", "rejected", "completed"] as const;
export const returnReasons = ["damaged_product", "wrong_product", "missing_product", "product_not_as_described", "size_issue", "quality_issue", "changed_mind", "duplicate_order", "late_delivery", "payment_issue", "order_cancelled", "other"] as const;
export const returnItemConditions = ["unopened", "unused", "used", "damaged", "defective", "missing_parts", "not_received", "unknown"] as const;
export const returnRefundMethods = ["original_payment_method", "wallet", "bank_transfer", "cash", "store_credit", "manual", "other"] as const;

const attachmentSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "", trim: true },
    fileType: { type: String, default: "", trim: true },
    fileName: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const returnItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    /** The size or colour, so that exactly this one goes back on sale. */
    variantId: { type: String, default: "", trim: true },
    name: { type: String, required: true, trim: true },
    sku: { type: String, default: "", trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, default: 0, min: 0 },
    total: { type: Number, default: 0, min: 0 },
    reason: { type: String, default: "", trim: true },
    condition: { type: String, enum: returnItemConditions, default: "unknown" },
    requestedRefundAmount: { type: Number, default: 0, min: 0 },
    approvedRefundAmount: { type: Number, default: 0, min: 0 },
    snapshot: { type: Schema.Types.Mixed, default: {} }
  },
  { _id: false }
);

const returnRequestSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    requestNumber: { type: String, required: true, trim: true, index: true },
    requestPrefix: { type: String, default: "RET", trim: true },
    requestDate: { type: Date, default: Date.now },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", default: null, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: "", lowercase: true, trim: true, index: true },
    customerPhone: { type: String, default: "", trim: true, index: true },
    requestType: { type: String, enum: returnRequestTypes, required: true, index: true },
    reason: { type: String, enum: returnReasons, required: true, index: true },
    reasonDetails: { type: String, default: "", trim: true, maxlength: 1000 },
    items: { type: [returnItemSchema], required: true },
    orderTotal: { type: Number, default: 0, min: 0 },
    requestedRefundAmount: { type: Number, required: true, min: 0 },
    approvedRefundAmount: { type: Number, default: 0, min: 0 },
    refundedAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "PKR", trim: true },
    requestStatus: { type: String, enum: returnRequestStatuses, default: "pending", index: true },
    refundStatus: { type: String, enum: returnRefundStatuses, default: "pending", index: true },
    returnStatus: { type: String, enum: returnItemStatuses, default: "pending", index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null },
    rejectedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    rejectedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "", trim: true },
    itemReceived: { type: Boolean, default: false },
    itemReceivedAt: { type: Date, default: null },
    receivedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    itemCondition: { type: String, enum: returnItemConditions, default: "unknown" },
    restockAllowed: { type: Boolean, default: false },
    /** When the items went back on sale. Set once, so they are never counted twice. */
    restockedAt: { type: Date, default: null },
    refundMethod: { type: String, enum: returnRefundMethods, default: null },
    refundReference: { type: String, default: "", trim: true },
    /** Where the credit is, when it was given instead of money. */
    creditCard: { type: Schema.Types.ObjectId, ref: "GiftCard", default: null },
    refundProcessedAt: { type: Date, default: null },
    refundProcessedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    attachments: { type: [attachmentSchema], default: [] },
    customerNotes: { type: String, default: "", trim: true },
    adminNotes: { type: String, default: "", trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

returnRequestSchema.index({ requestStatus: 1, refundStatus: 1 });
returnRequestSchema.index({ customerEmail: 1, createdAt: -1 });
returnRequestSchema.index({ orderId: 1, createdAt: -1 });
returnRequestSchema.index({ createdAt: -1 });
returnRequestSchema.index({ requestNumber: "text", customerName: "text", customerEmail: "text", customerPhone: "text", reasonDetails: "text", customerNotes: "text", adminNotes: "text", refundReference: "text" });
returnRequestSchema.index({ storeId: 1, requestNumber: 1 }, { unique: true });

returnRequestSchema.plugin(tenantScopePlugin);

export type ReturnRequest = InferSchemaType<typeof returnRequestSchema> & { _id: Types.ObjectId };
export const ReturnRequestModel = model("ReturnRequest", returnRequestSchema);
