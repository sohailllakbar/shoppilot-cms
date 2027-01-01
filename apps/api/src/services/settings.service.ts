import { getTenantContext } from "../context/tenant-context.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { firstDayMessageRules } from "../utils/day-messages.js";
import { payToText, type PayTo } from "../utils/pay-to.js";
import { safeTimeZone } from "../utils/timezone.js";
import type { UpdateSettingsInput } from "../validations/settings.validation.js";

const defaultProductInfoBlocks = [
  { id: "productLabel", enabled: false, order: 0, customLabel: "", settings: {} },
  { id: "title", enabled: true, order: 1, customLabel: "", settings: {} },
  { id: "shortDescription", enabled: true, order: 2, customLabel: "", settings: {} },
  { id: "price", enabled: true, order: 3, customLabel: "", settings: {} },
  { id: "discountBadge", enabled: true, order: 4, customLabel: "Save", settings: {} },
  { id: "category", enabled: true, order: 5, customLabel: "Category", settings: {} },
  { id: "stockStatus", enabled: true, order: 6, customLabel: "Availability", settings: {} },
  { id: "wishlist", enabled: true, order: 7, customLabel: "Wishlist", settings: {} },
  { id: "sku", enabled: true, order: 8, customLabel: "SKU", settings: {} },
  { id: "tags", enabled: true, order: 9, customLabel: "Tags", settings: {} },
  { id: "supportLink", enabled: true, order: 10, customLabel: "Ask about this product", settings: {} }
];

const defaultProductInfoSections = [
  { id: "description", enabled: true, order: 0, label: "Description", displayMode: "accordion", defaultOpen: true, content: "", settings: {} },
  { id: "sizeGuide", enabled: true, order: 1, label: "Size guide", displayMode: "accordion", defaultOpen: false, content: "", settings: {} },
  { id: "shipping", enabled: true, order: 2, label: "Shipping", displayMode: "accordion", defaultOpen: false, content: "", settings: {} },
  { id: "returns", enabled: true, order: 3, label: "Returns & exchange", displayMode: "accordion", defaultOpen: false, content: "", settings: {} },
  { id: "care", enabled: true, order: 4, label: "Care instructions", displayMode: "accordion", defaultOpen: false, content: "", settings: {} },
  { id: "specifications", enabled: true, order: 5, label: "Specifications", displayMode: "spec_table", defaultOpen: false, content: "", settings: {} },
  { id: "faqs", enabled: false, order: 6, label: "FAQs", displayMode: "accordion", defaultOpen: false, content: "", settings: {} },
  { id: "reviews", enabled: false, order: 7, label: "Reviews", displayMode: "stacked", defaultOpen: false, content: "", settings: {} },
  { id: "dynamicAttributes", enabled: true, order: 8, label: "Product attributes", displayMode: "spec_table", defaultOpen: false, content: "", settings: {} }
];

const defaultProductPageTrustBlocks = [
  { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "", icon: "truck", settings: {} },
  { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "", icon: "refresh", settings: {} },
  { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield", settings: {} },
  { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support", settings: {} },
  { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge", settings: {} },
  { id: "payment", enabled: true, order: 5, title: "Payment options", text: "", icon: "payment", settings: {} }
];

export const defaultSettings = {
  storeName: "ShopPilot Store",
  storeTagline: "Modern online shopping experience",
  storeDescription: "A professional e-commerce store powered by ShopPilot CMS",
  storeEmail: "support@example.com",
  storePhone: "",
  storeAddress: "",
  taxNumber: "",
  supportEmail: "support@example.com",
  logo: "",
  logoPublicId: "",
  favicon: "",
  faviconPublicId: "",
  headerLogoEnabled: true,
  headerStoreNameEnabled: true,
  headerSearchEnabled: true,
  headerAccountEnabled: true,
  headerWishlistEnabled: true,
  headerCartEnabled: true,
  headerCartLabel: "Bag",
  announcementBarEnabled: true,
  announcementText: "",
  announcementLinkLabel: "Shop now",
  announcementLinkUrl: "/products",
  storeType: "clothes",
  storeLook: "clean",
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
  secondLanguage: "" as const,
  deliveryFee: 200,
  freeDeliveryThreshold: 5000,
  taxEnabled: false,
  guestCheckoutEnabled: true,
  giftsEnabled: false,
  bagRemindersEnabled: false,
  dayMessages: { ...firstDayMessageRules },
  giftWrapEnabled: true,
  giftWrapPrice: 0,
  giftWrapText: "",
  returnDays: 0,
  taxRate: 0,
  cashOnDeliveryEnabled: true,
  onlinePaymentEnabled: false,
  bankTransferEnabled: false,
  payTo: [],
  payNote: "",
  bankTransferDetails: "",
  maintenanceMode: false,
  maintenanceMessage: "We are currently improving our store. Please check back soon.",
  isStoreActive: true,
  metaPixelId: "",
  tiktokPixelId: "",
  googleAnalyticsId: "",
  askBeforeTracking: false,
  copyrightText: "",
  privacyPolicyUrl: "",
  termsAndConditionsUrl: "",
  returnPolicyUrl: "",
  productPageTemplate: "balanced",
  productPageBreadcrumbStyle: "minimal",
  productPageMediaLayout: "thumbs_left",
  productPageImageFit: "cover",
  productPageImageAspectRatio: "portrait",
  productPageZoomMode: "hover",
  productPageShowThumbnails: true,
  productPageBadgePosition: "top_left",
  productPageMobileGalleryMode: "thumbnails",
  productPageInfoStyle: "clean",
  productPagePrimaryCtaLabel: "Add to bag",
  productPageShowBuyNow: true,
  productPageBuyNowLabel: "Buy it now",
  productPageShowWishlistButton: true,
  productPageWishlistLabel: "Wishlist",
  productPageShowQuantitySelector: true,
  productPageCartFeedbackStyle: "inline",
  productPageSoldOutLabel: "Sold out",
  productPageShowLowStockMessage: true,
  productPageLowStockThreshold: 5,
  productPagePurchaseButtonLayout: "stacked",
  productPagePurchaseButtonSize: "standard",
  productPageBackLinkLabel: "Back to products",
  productPageProductLabel: "Product detail",
  productPageRelatedTitle: "You may also like",
  productPageRelatedEyebrow: "",
  productPageRelatedDescription: "",
  productPageRelatedSource: "same_category",
  productPageRelatedLimit: 4,
  productPageRelatedLayout: "grid",
  productPageRelatedDesktopColumns: 4,
  productPageRelatedMobileColumns: 2,
  productPageRelatedShowPrice: true,
  productPageRelatedShowWishlist: true,
  productPageRelatedShowViewAll: true,
  productPageStickyBuyEnabled: true,
  productPageShowTrustNotes: true,
  productPageShowRelatedProducts: true,
  productPageDefaultProductType: "clothing",
  productPageShowSizeGuide: true,
  productPageSizeGuideLabel: "Size guide",
  productPageSizeGuideUrl: "",
  productPageShowSku: true,
  productPageShowCategoryMeta: true,
  productPageShowTags: true,
  productPageShowCareInfo: true,
  productPageCareInfoTitle: "Care instructions",
  productPageCareInfoText: "",
  productPageShowShippingInfo: true,
  productPageShippingInfoTitle: "",
  productPageShippingInfoText: "",
  productPageShowAskQuestion: true,
  productPageTrustBlockLayout: "compact",
  productPageTrustBlocks: defaultProductPageTrustBlocks,
  productPageShowAttributes: true,
  productPageAttributesTitle: "Specifications",
  productPageAttributesDisplayMode: "table",
  productPageShowAttributeGroups: true,
  productPageShowVariantSummary: false,
  productPageVariantSummaryLabel: "Selected options",
  productPageMobileAttributesMode: "accordion",
  productPageInfoBlocks: defaultProductInfoBlocks,
  productPageInfoSections: defaultProductInfoSections,
  updatedBy: null
};

/**
 * The store's configured IANA timezone (Settings.timezone), falling back to
 * UTC if unset/invalid. Every "today" / "this month" / schedule boundary
 * must be computed in this zone, not the server process's local timezone —
 * otherwise it silently drifts by hours for any store outside whatever
 * timezone the server happens to run in. Shared by analytics.service.ts and
 * announcementBar.service.ts rather than each keeping its own copy.
 */
export const getStoreTimeZone = async (): Promise<string> => {
  const settings = await SettingsModel.findOne().select("timezone");
  return safeTimeZone(settings?.timezone);
};

/** The country of the shop, for the way it writes days and words. */
export const getStoreCountry = async () => (await SettingsModel.findOne().select("country").lean())?.country ?? "";

/** What a shop starts with: its own name wherever shoppers and search engines read one. */
const firstSettings = async () => {
  const storeId = getTenantContext()?.storeId;
  const store = storeId ? await StoreModel.findById(storeId).select("name").lean() : null;
  if (!store) return defaultSettings;

  return {
    ...defaultSettings,
    storeName: store.name,
    storeDescription: "",
    // Empty follows the store's name, and the year.
    metaTitle: "",
    copyrightText: ""
  };
};

export const getStoreSettings = async () => {
  const settings = await SettingsModel.findOne({});
  if (settings) return settings;

  // Two first visitors at the same moment still make only one.
  return SettingsModel.findOneAndUpdate(
    {},
    { $setOnInsert: await firstSettings() },
    {
      returnDocument: "after",
      runValidators: true,
      upsert: true
    }
  );
};

/** Texts that only repeat the store's name were once made from it. After a new name they are left to follow it. */
const forgetOldName = (input: UpdateSettingsInput, current: { storeName: string; metaTitle?: string | null; copyrightText?: string | null }) => {
  const oldName = current.storeName;
  if (!input.storeName || input.storeName === oldName) return {};
  return {
    ...((input.metaTitle ?? current.metaTitle) === oldName ? { metaTitle: "" } : {}),
    ...((input.copyrightText ?? current.copyrightText ?? "").replace(/^©\s*\d{4}\s+/, "") === `${oldName}. All rights reserved.` ? { copyrightText: "" } : {})
  };
};

/** The accounts and their plain words always say the same, whichever of them was changed. */
const payToChanges = (input: UpdateSettingsInput, current: { payTo?: PayTo[] | null; payNote?: string | null }) => {
  if (input.payTo || input.payNote !== undefined) return { bankTransferDetails: payToText(input.payTo ?? current.payTo ?? [], input.payNote ?? current.payNote ?? "") };
  return input.bankTransferDetails === undefined ? {} : { payTo: [], payNote: "" };
};

export const updateStoreSettings = async (input: UpdateSettingsInput, userId: string) => {
  const currentSettings = await getStoreSettings();
  if (input.isStoreActive && currentSettings.isStoreActive === false && (await ProductModel.exists({ isSample: true }))) {
    throw new ApiError(409, "Your store still has sample products, and nobody should be able to order them. Take them away first: Products, \"Take the samples away\". Then switch ordering on.");
  }
  const updatePayload = {
    ...input,
    ...forgetOldName(input, currentSettings),
    ...payToChanges(input, currentSettings),
    // toObject: copied as it is, a part of a saved record brings its old values along, and those win over the new ones.
    ...(input.socialLinks ? { socialLinks: { ...currentSettings.toObject().socialLinks, ...input.socialLinks } } : {}),
    updatedBy: userId
  };

  return SettingsModel.findOneAndUpdate(
    {},
    { $set: updatePayload },
    {
      returnDocument: "after",
      runValidators: true,
      upsert: true
    }
  );
};

export const resetStoreSettings = async (userId: string) => {
  // The products stay, so what the shop sells stays too.
  const { storeType: _kept, ...first } = await firstSettings();
  return SettingsModel.findOneAndUpdate(
    {},
    {
      $set: {
        ...first,
        updatedBy: userId
      }
    },
    {
      returnDocument: "after",
      runValidators: true,
      upsert: true
    }
  );
};

export const dismissOnboarding = async (userId: string) => {
  // Ensure the singleton settings doc exists first (same as
  // updateStoreSettings) — an upsert here without the full defaultSettings
  // payload would otherwise fail the schema's required fields on insert.
  await getStoreSettings();

  return SettingsModel.findOneAndUpdate(
    {},
    { $set: { onboardingDismissedAt: new Date(), updatedBy: userId } },
    { returnDocument: "after", runValidators: true }
  );
};
