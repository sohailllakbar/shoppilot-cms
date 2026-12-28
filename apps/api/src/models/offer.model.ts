import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/**
 * Something that makes a whole bag cheaper:
 * - "set": a few products that cost less together, with `percent` off or a `price` of their own.
 * - "more": buy some, get some free. In each group of `buy` + `free` pieces the cheapest cost `percent` less.
 * - "gift": the one product in `products` is free from `amount`.
 * - "first": `percent` or `amount` off the first order of a customer.
 */
export const offerKinds = ["set", "more", "gift", "first"] as const;
export const offerScopes = ["all", "category", "products"] as const;

const offerSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    kind: { type: String, enum: offerKinds, required: true, default: "set" },
    /** Shoppers see it on the product page, in the bag and on the order. */
    name: { type: String, required: true, trim: true },
    products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    percent: { type: Number, default: null, min: 1, max: 100 },
    price: { type: Number, default: null, min: 0 },
    amount: { type: Number, default: null, min: 0 },
    buy: { type: Number, default: null, min: 1 },
    free: { type: Number, default: null, min: 1 },
    /** Only for "more": which pieces count. */
    scope: { type: String, enum: offerScopes, default: "all" },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, required: true, default: true }
  },
  { timestamps: true }
);

offerSchema.index({ storeId: 1, isActive: 1, products: 1 });

offerSchema.plugin(tenantScopePlugin);

export type Offer = InferSchemaType<typeof offerSchema> & { _id: Types.ObjectId };
export type OfferKind = (typeof offerKinds)[number];

export const OfferModel = model("Offer", offerSchema);
