import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

const taxCalculationLogSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxableAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR", trim: true },
    country: { type: String, default: "", trim: true, index: true },
    province: { type: String, default: "", trim: true, index: true },
    city: { type: String, default: "", trim: true, index: true },
    customerType: { type: String, default: "guest" },
    paymentMethod: { type: String, default: "" },
    shippingMethod: { type: String, default: "" },
    appliedRules: { type: [Schema.Types.Mixed], default: [] },
    totalTax: { type: Number, default: 0 },
    totalFees: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    breakdown: { type: [Schema.Types.Mixed], default: [] },
    orderId: { type: Schema.Types.ObjectId, default: null, index: true },
    cartId: { type: Schema.Types.ObjectId, default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    sessionId: { type: String, default: "", trim: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

taxCalculationLogSchema.index({ createdAt: -1 });
taxCalculationLogSchema.index({ createdAt: -1, country: 1 });

taxCalculationLogSchema.plugin(tenantScopePlugin);

export type TaxCalculationLog = InferSchemaType<typeof taxCalculationLogSchema> & { _id: Types.ObjectId };
export const TaxCalculationLogModel = model("TaxCalculationLog", taxCalculationLogSchema);
