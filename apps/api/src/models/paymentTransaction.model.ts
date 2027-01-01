import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const paymentStatuses = ["pending", "authorized", "paid", "verified", "failed", "cancelled", "refunded", "partially_refunded"] as const;
export const paymentMethods = ["cod", "online", "card", "bank_transfer", "wallet", "cash", "other"] as const;
export const paymentProviders = ["manual", "stripe", "paypal", "razorpay", "payfast", "easypaisa", "jazzcash", "bank", "cod", "other"] as const;

const paymentTransactionSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    transactionNumber: { type: String, required: true, trim: true, index: true },
    transactionPrefix: { type: String, default: "PAY", trim: true },
    transactionDate: { type: Date, default: Date.now, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", default: null, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    customerName: { type: String, required: true, trim: true, minlength: 2 },
    customerEmail: { type: String, default: "", lowercase: true, trim: true, index: true },
    customerPhone: { type: String, default: "", trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR", trim: true },
    paymentMethod: { type: String, enum: paymentMethods, required: true, index: true },
    paymentProvider: { type: String, enum: paymentProviders, default: "manual", required: true, index: true },
    paymentStatus: { type: String, enum: paymentStatuses, default: "pending", required: true, index: true },
    paymentReference: { type: String, default: "", trim: true },
    gatewayTransactionId: { type: String, default: "", trim: true },
    /** The page of a card company where this was paid. Only services/cardDoor.service.ts sets it. */
    payPage: { type: Schema.Types.ObjectId, ref: "PayPage" },
    refundedAmount: { type: Number, default: 0, min: 0 },
    refundReference: { type: String, default: "", trim: true },
    refundedAt: { type: Date, default: null },
    refundedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    failureReason: { type: String, default: "", trim: true },
    failedAt: { type: Date, default: null },
    notes: { type: String, default: "", trim: true },
    internalNotes: { type: String, default: "", trim: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    /** Empty when the shopper wrote it. */
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

paymentTransactionSchema.index({ paymentStatus: 1, createdAt: -1 });
paymentTransactionSchema.index({ paymentMethod: 1, paymentProvider: 1 });
paymentTransactionSchema.index({ customerEmail: 1, createdAt: -1 });
paymentTransactionSchema.index({ orderId: 1, createdAt: -1 });
paymentTransactionSchema.index({ invoiceId: 1, createdAt: -1 });
paymentTransactionSchema.index({
  transactionNumber: "text",
  customerName: "text",
  customerEmail: "text",
  customerPhone: "text",
  paymentReference: "text",
  gatewayTransactionId: "text",
  notes: "text",
  internalNotes: "text"
});
paymentTransactionSchema.index({ storeId: 1, transactionNumber: 1 }, { unique: true });
// One page is one payment, and one payment of the company is for one page. However often the company tells us.
paymentTransactionSchema.index({ storeId: 1, payPage: 1 }, { unique: true, partialFilterExpression: { payPage: { $exists: true } } });
paymentTransactionSchema.index({ storeId: 1, paymentProvider: 1, gatewayTransactionId: 1 }, { unique: true, partialFilterExpression: { payPage: { $exists: true } } });

paymentTransactionSchema.plugin(tenantScopePlugin);

export type PaymentTransaction = InferSchemaType<typeof paymentTransactionSchema> & { _id: Types.ObjectId };
export const PaymentTransactionModel = model("PaymentTransaction", paymentTransactionSchema);
