import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const socialLinksSchema = new Schema(
  {
    facebook: { type: String, default: "", trim: true },
    instagram: { type: String, default: "", trim: true },
    twitter: { type: String, default: "", trim: true },
    linkedin: { type: String, default: "", trim: true },
    youtube: { type: String, default: "", trim: true },
    tiktok: { type: String, default: "", trim: true },
    whatsapp: { type: String, default: "", trim: true }
  },
  {
    _id: false
  }
);

const settingsSchema = new Schema(
  {
    singletonKey: {
      type: String,
      default: "store-settings",
      unique: true,
      immutable: true
    },
    storeName: { type: String, required: true, trim: true },
    storeTagline: { type: String, default: "", trim: true },
    storeDescription: { type: String, default: "", trim: true },
    storeEmail: { type: String, required: true, trim: true },
    storePhone: { type: String, default: "", trim: true },
    storeAddress: { type: String, default: "", trim: true },
    supportEmail: { type: String, required: true, trim: true },
    logo: { type: String, default: "", trim: true },
    logoPublicId: { type: String, default: "", trim: true },
    favicon: { type: String, default: "", trim: true },
    faviconPublicId: { type: String, default: "", trim: true },
    primaryColor: { type: String, required: true, trim: true },
    secondaryColor: { type: String, required: true, trim: true },
    metaTitle: { type: String, required: true, trim: true },
    metaDescription: { type: String, required: true, trim: true },
    metaKeywords: { type: [String], default: [] },
    ogImage: { type: String, default: "", trim: true },
    ogImagePublicId: { type: String, default: "", trim: true },
    socialLinks: {
      type: socialLinksSchema,
      default: () => ({})
    },
    currency: { type: String, required: true, uppercase: true, trim: true },
    currencySymbol: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    timezone: { type: String, required: true, trim: true },
    language: { type: String, required: true, trim: true },
    deliveryFee: { type: Number, default: 0, min: 0 },
    freeDeliveryThreshold: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    cashOnDeliveryEnabled: { type: Boolean, default: true },
    onlinePaymentEnabled: { type: Boolean, default: false },
    bankTransferEnabled: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, default: "", trim: true },
    isStoreActive: { type: Boolean, default: true },
    copyrightText: { type: String, default: "", trim: true },
    privacyPolicyUrl: { type: String, default: "", trim: true },
    termsAndConditionsUrl: { type: String, default: "", trim: true },
    returnPolicyUrl: { type: String, default: "", trim: true },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

export type Settings = InferSchemaType<typeof settingsSchema> & {
  _id: Types.ObjectId;
};

export const SettingsModel = model("Settings", settingsSchema);
