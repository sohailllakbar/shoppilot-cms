import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const paymentHistoryActionTypes = ["create", "update", "status_change", "mark_paid", "mark_failed", "mark_refunded", "delete"] as const;

const paymentHistorySchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    payment: { type: Schema.Types.ObjectId, ref: "PaymentTransaction", required: true, index: true },
    transactionNumber: { type: String, required: true, trim: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", default: null, index: true },
    actionType: { type: String, enum: paymentHistoryActionTypes, required: true, index: true },
    statusBefore: { type: String, default: "", trim: true },
    statusAfter: { type: String, default: "", trim: true },
    amountBefore: { type: Number, default: 0, min: 0 },
    amountAfter: { type: Number, default: 0, min: 0 },
    refundedAmountBefore: { type: Number, default: 0, min: 0 },
    refundedAmountAfter: { type: Number, default: 0, min: 0 },
    reason: { type: String, default: "", trim: true },
    note: { type: String, default: "", trim: true },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

paymentHistorySchema.index({ payment: 1, createdAt: -1 });
paymentHistorySchema.index({ orderId: 1, createdAt: -1 });
paymentHistorySchema.index({ invoiceId: 1, createdAt: -1 });

paymentHistorySchema.plugin(tenantScopePlugin);

export type PaymentHistory = InferSchemaType<typeof paymentHistorySchema> & { _id: Types.ObjectId };
export const PaymentHistoryModel = model("PaymentHistory", paymentHistorySchema);
