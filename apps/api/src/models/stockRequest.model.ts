import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** A shopper who wants to hear when something sold out can be bought again. */
const stockRequestSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    /** Kept, so the request still makes sense after the product is deleted. */
    productName: { type: String, required: true, trim: true },
    /** Empty when the product has no variants with their own stock. */
    variantId: { type: String, default: "", trim: true },
    /** What the shopper wants, in words: "M, Black". */
    choice: { type: String, default: "", trim: true },
    name: { type: String, default: "", trim: true },
    phone: { type: String, required: true, trim: true },
    /** The last digits only, so 0300 1234567 and +92 300 1234567 are one person. */
    phoneKey: { type: String, required: true },
    status: { type: String, enum: ["waiting", "told"], default: "waiting", required: true },
    toldAt: { type: Date, default: null }
  },
  { timestamps: true }
);

stockRequestSchema.index({ storeId: 1, status: 1, createdAt: 1 });
stockRequestSchema.index({ storeId: 1, product: 1, variantId: 1, choice: 1, phoneKey: 1 }, { unique: true, partialFilterExpression: { status: "waiting" } });

stockRequestSchema.plugin(tenantScopePlugin);

export type StockRequest = InferSchemaType<typeof stockRequestSchema> & { _id: Types.ObjectId };

export const StockRequestModel = model("StockRequest", stockRequestSchema);
