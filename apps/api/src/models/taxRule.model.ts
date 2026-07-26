import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const taxRuleTypes = ["tax", "vat", "gst", "sales_tax", "service_fee", "platform_fee", "processing_fee", "environmental_fee", "other_fee"] as const;
export const taxValueTypes = ["percentage", "fixed"] as const;
export const taxFeeTypes = ["tax", "fee"] as const;
export const taxPriceModes = ["exclusive", "inclusive"] as const;
export const taxAppliesTo = ["order", "shipping", "products", "specific_products", "categories", "payment_method", "customer_type"] as const;
export const taxCustomerTypes = ["guest", "registered", "wholesale", "business", "tax_exempt", "other"] as const;
export const taxPaymentMethods = ["cod", "online", "card", "bank_transfer", "wallet", "other"] as const;
export const taxShippingMethods = ["standard", "express", "pickup", "other"] as const;

const taxRuleSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    ruleType: { type: String, enum: taxRuleTypes, required: true, index: true },
    taxType: { type: String, enum: taxValueTypes, default: "percentage" },
    feeType: { type: String, enum: taxFeeTypes, default: "tax", index: true },
    rate: { type: Number, default: 0, min: 0, max: 100 },
    fixedAmount: { type: Number, default: 0, min: 0 },
    calculationType: { type: String, enum: taxValueTypes, default: "percentage", index: true },
    priceMode: { type: String, enum: taxPriceModes, default: "exclusive", index: true },
    country: { type: String, default: "", trim: true, index: true },
    province: { type: String, default: "", trim: true, index: true },
    city: { type: String, default: "", trim: true, index: true },
    postalCodes: { type: [String], default: [] },
    appliesTo: { type: String, enum: taxAppliesTo, default: "order", index: true },
    productCategories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    customerTypes: { type: [String], default: [] },
    paymentMethods: { type: [String], default: [] },
    shippingMethods: { type: [String], default: [] },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxOrderAmount: { type: Number, default: null, min: 0 },
    isCompound: { type: Boolean, default: false },
    compoundOn: { type: [String], default: [] },
    priority: { type: Number, default: 0, index: true },
    isDefault: { type: Boolean, default: false, index: true },
    startsAt: { type: Date, default: null, index: true },
    endsAt: { type: Date, default: null, index: true },
    label: { type: String, default: "", trim: true },
    displayOnInvoice: { type: Boolean, default: true },
    displayOnCheckout: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0, index: true },
    notes: { type: String, default: "", trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

taxRuleSchema.index({ name: "text", slug: "text", description: "text", ruleType: "text", label: "text", country: "text", province: "text", city: "text", notes: "text" });
taxRuleSchema.index({ isActive: 1, country: 1, province: 1, city: 1 });
taxRuleSchema.index({ isActive: 1, ruleType: 1 });
taxRuleSchema.index({ isActive: 1, appliesTo: 1 });
taxRuleSchema.index({ priority: -1, sortOrder: 1 });
taxRuleSchema.index({ createdAt: -1 });
taxRuleSchema.index({ storeId: 1, slug: 1 }, { unique: true });

taxRuleSchema.plugin(tenantScopePlugin);

export type TaxRule = InferSchemaType<typeof taxRuleSchema> & { _id: Types.ObjectId };
export const TaxRuleModel = model("TaxRule", taxRuleSchema);
