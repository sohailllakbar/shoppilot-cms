import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

const shippingZoneSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    country: { type: String, required: true, default: "Pakistan", trim: true, index: true },
    province: { type: String, default: "", trim: true, index: true },
    /** At home. Empty for a zone of other countries. */
    cities: { type: [String], required: true, index: true },
    /** Other countries the shop sends to, by the names of utils/world.ts. Empty for cities at home. */
    countries: { type: [String], default: [] },
    postalCodes: { type: [String], default: [], index: true },
    baseShippingFee: { type: Number, required: true, min: 0 },
    freeShippingThreshold: { type: Number, default: 0, min: 0 },
    expressShippingFee: { type: Number, default: 0, min: 0 },
    estimatedDeliveryDays: { type: String, default: "", trim: true },
    minDeliveryDays: { type: Number, default: 0, min: 0 },
    maxDeliveryDays: { type: Number, default: 0, min: 0 },
    supportsCOD: { type: Boolean, default: true, required: true, index: true },
    supportsOnlinePayment: { type: Boolean, default: true, required: true },
    supportsExpressDelivery: { type: Boolean, default: false, required: true, index: true },
    expressDeliveryDays: { type: Number, default: 0, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxOrderAmount: { type: Number, default: null, min: 0 },
    isActive: { type: Boolean, default: true, required: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0, index: true },
    courierPartner: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

shippingZoneSchema.index({
  name: "text",
  slug: "text",
  description: "text",
  country: "text",
  province: "text",
  cities: "text",
  postalCodes: "text",
  courierPartner: "text"
});
shippingZoneSchema.index({ isActive: 1, cities: 1 });
shippingZoneSchema.index({ country: 1, province: 1 });
shippingZoneSchema.index({ createdAt: -1 });
shippingZoneSchema.index({ storeId: 1, slug: 1 }, { unique: true });

shippingZoneSchema.plugin(tenantScopePlugin);

export type ShippingZone = InferSchemaType<typeof shippingZoneSchema> & {
  _id: Types.ObjectId;
};

export const ShippingZoneModel = model("ShippingZone", shippingZoneSchema);
