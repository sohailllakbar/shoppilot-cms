import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const invoiceActionTypes = ["create", "update", "status_change", "mark_paid", "mark_unpaid", "partial_payment", "cancel", "refund", "delete", "send", "pdf_generated"] as const;

const invoiceHistorySchema = new Schema(
  {
    invoice: { type: Schema.Types.ObjectId, ref: "Invoice", required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null, index: true },
    actionType: { type: String, enum: invoiceActionTypes, required: true, index: true },
    statusBefore: { type: String, default: "", trim: true },
    statusAfter: { type: String, default: "", trim: true },
    paymentStatusBefore: { type: String, default: "", trim: true },
    paymentStatusAfter: { type: String, default: "", trim: true },
    amountPaidBefore: { type: Number, default: 0 },
    amountPaidAfter: { type: Number, default: 0 },
    amountDueBefore: { type: Number, default: 0 },
    amountDueAfter: { type: Number, default: 0 },
    reason: { type: String, default: "", trim: true },
    note: { type: String, default: "", trim: true },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

invoiceHistorySchema.index({ invoice: 1, createdAt: -1 });
export type InvoiceHistory = InferSchemaType<typeof invoiceHistorySchema> & { _id: Types.ObjectId };
export const InvoiceHistoryModel = model("InvoiceHistory", invoiceHistorySchema);
