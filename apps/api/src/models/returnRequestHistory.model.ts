import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const returnRequestActionTypes = ["create", "update", "status_change", "approve", "reject", "mark_received", "mark_refunded", "cancel", "close", "delete"] as const;

const returnRequestHistorySchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    request: { type: Schema.Types.ObjectId, ref: "ReturnRequest", required: true, index: true },
    requestNumber: { type: String, required: true, trim: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", default: null, index: true },
    actionType: { type: String, enum: returnRequestActionTypes, required: true, index: true },
    statusBefore: { type: String, default: "", trim: true },
    statusAfter: { type: String, default: "", trim: true },
    refundStatusBefore: { type: String, default: "", trim: true },
    refundStatusAfter: { type: String, default: "", trim: true },
    returnStatusBefore: { type: String, default: "", trim: true },
    returnStatusAfter: { type: String, default: "", trim: true },
    approvedRefundAmountBefore: { type: Number, default: 0 },
    approvedRefundAmountAfter: { type: Number, default: 0 },
    refundedAmountBefore: { type: Number, default: 0 },
    refundedAmountAfter: { type: Number, default: 0 },
    reason: { type: String, default: "", trim: true },
    note: { type: String, default: "", trim: true },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

returnRequestHistorySchema.index({ request: 1, createdAt: -1 });

returnRequestHistorySchema.plugin(tenantScopePlugin);

export type ReturnRequestHistory = InferSchemaType<typeof returnRequestHistorySchema> & { _id: Types.ObjectId };
export const ReturnRequestHistoryModel = model("ReturnRequestHistory", returnRequestHistorySchema);
