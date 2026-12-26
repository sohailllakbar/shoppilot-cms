import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const saleScopes = ["all", "category", "collection"] as const;

/** "20% off all dresses until Sunday": one sale on many products. */
const saleSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    name: { type: String, required: true, trim: true },
    percent: { type: Number, required: true, min: 1, max: 90 },
    scope: { type: String, enum: saleScopes, required: true, default: "all" },
    /** The category or collection; empty when the sale is on everything. */
    target: { type: Schema.Types.ObjectId, default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, required: true, default: true },
    /** Whether the products have its prices now. The sale clock compares this with the dates. */
    isApplied: { type: Boolean, required: true, default: false }
  },
  { timestamps: true }
);

saleSchema.index({ storeId: 1, createdAt: -1 });
saleSchema.index({ isApplied: 1, isActive: 1 });

saleSchema.plugin(tenantScopePlugin);

export type Sale = InferSchemaType<typeof saleSchema> & { _id: Types.ObjectId };

export const SaleModel = model("Sale", saleSchema);
