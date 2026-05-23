import { SettingsModel } from "../models/settings.model.js";
import type { UpdateSettingsInput } from "../validations/settings.validation.js";

const singletonKey = "store-settings";

export const defaultSettings = {
  singletonKey,
  storeName: "ShopPilot Store",
  storeTagline: "Modern online shopping experience",
  storeDescription: "A professional e-commerce store powered by ShopPilot CMS",
  storeEmail: "support@example.com",
  storePhone: "",
  storeAddress: "",
  supportEmail: "support@example.com",
  logo: "",
  logoPublicId: "",
  favicon: "",
  faviconPublicId: "",
  primaryColor: "#111827",
  secondaryColor: "#f59e0b",
  metaTitle: "ShopPilot Store",
  metaDescription: "Shop quality products online",
  metaKeywords: ["ecommerce", "shopping", "online store"],
  ogImage: "",
  ogImagePublicId: "",
  socialLinks: {
    facebook: "",
    instagram: "",
    twitter: "",
    linkedin: "",
    youtube: "",
    tiktok: "",
    whatsapp: ""
  },
  currency: "PKR",
  currencySymbol: "Rs",
  country: "Pakistan",
  timezone: "Asia/Karachi",
  language: "en",
  deliveryFee: 200,
  freeDeliveryThreshold: 5000,
  taxRate: 0,
  cashOnDeliveryEnabled: true,
  onlinePaymentEnabled: false,
  bankTransferEnabled: false,
  maintenanceMode: false,
  maintenanceMessage: "We are currently improving our store. Please check back soon.",
  isStoreActive: true,
  copyrightText: "© 2026 ShopPilot Store. All rights reserved.",
  privacyPolicyUrl: "",
  termsAndConditionsUrl: "",
  returnPolicyUrl: "",
  updatedBy: null
};

export const getStoreSettings = async () => {
  return SettingsModel.findOneAndUpdate(
    { singletonKey },
    { $setOnInsert: defaultSettings },
    {
      new: true,
      runValidators: true,
      upsert: true
    }
  );
};

export const updateStoreSettings = async (input: UpdateSettingsInput, userId: string) => {
  const currentSettings = await getStoreSettings();
  const updatePayload = {
    ...input,
    socialLinks: {
      ...currentSettings.socialLinks,
      ...(input.socialLinks ?? {})
    },
    updatedBy: userId
  };

  return SettingsModel.findOneAndUpdate(
    { singletonKey },
    { $set: updatePayload },
    {
      new: true,
      runValidators: true,
      upsert: true
    }
  );
};

export const resetStoreSettings = async (userId: string) => {
  return SettingsModel.findOneAndUpdate(
    { singletonKey },
    {
      $set: {
        ...defaultSettings,
        updatedBy: userId
      }
    },
    {
      new: true,
      runValidators: true,
      upsert: true
    }
  );
};
