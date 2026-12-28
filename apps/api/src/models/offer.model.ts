import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const offerKinds = ["set"] as const;

/** Something that makes a whole bag cheaper. A "set" is a few products that cost less together. */
const offerSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    kind: { type: String, enum: offerKinds, required: true, default: "set" },
    /** Shoppers see it on the product page, in the bag and on the order. */
    name: { type: String, required: true, trim: true },
    products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    /** A set has one of these two: so many percent off, or its own price. */
    percent: { type: Number, default: null, min: 1, max: 90 },
    price: { type: Number, default: null, min: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, required: true, default: true }
  },
  { timestamps: true }
);

offerSchema.index({ storeId: 1, isActive: 1, products: 1 });

offerSchema.plugin(tenantScopePlugin);

export type Offer = InferSchemaType<typeof offerSchema> & { _id: Types.ObjectId };

export const OfferModel = model("Offer", offerSchema);
