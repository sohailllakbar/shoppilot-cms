import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";
import { payToKinds } from "../utils/pay-to.js";
import { firstDayMessageRules } from "../utils/day-messages.js";
import { shopLanguageCodes } from "../utils/shop-language.js";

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

const productInfoBlockSchema = new Schema(
  {
    id: {
      type: String,
      enum: [
        "productLabel",
        "title",
        "shortDescription",
        "price",
        "discountBadge",
        "category",
        "sku",
        "tags",
        "stockStatus",
        "wishlist",
        "supportLink"
      ],
      required: true,
      trim: true
    },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0 },
    customLabel: { type: String, default: "", trim: true },
    settings: { type: Schema.Types.Mixed, default: () => ({}) }
  },
  {
    _id: false
  }
);

const productPageInfoSectionSchema = new Schema(
  {
    id: {
      type: String,
      enum: ["description", "sizeGuide", "shipping", "returns", "care", "specifications", "faqs", "reviews", "dynamicAttributes"],
      required: true,
      trim: true
    },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0 },
    label: { type: String, default: "", trim: true },
    displayMode: { type: String, enum: ["accordion", "tabs", "stacked", "cards", "spec_table"], default: "accordion", trim: true },
    defaultOpen: { type: Boolean, default: false },
    content: { type: String, default: "", trim: true },
    settings: { type: Schema.Types.Mixed, default: () => ({}) }
  },
  { _id: false }
);

const productPageTrustBlockSchema = new Schema(
  {
    id: {
      type: String,
      enum: ["delivery", "returns", "secureCheckout", "support", "guarantee", "payment"],
      required: true,
      trim: true
    },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0 },
    title: { type: String, default: "", trim: true },
    text: { type: String, default: "", trim: true },
    icon: {
      type: String,
      enum: ["truck", "refresh", "shield", "support", "badge", "payment"],
      default: "badge",
      trim: true
    },
    settings: { type: Schema.Types.Mixed, default: () => ({}) }
  },
  { _id: false }
);

/** What a store sells. The questions and words of each kind stand in packages/shared/src/storeTypes.ts. */
export const storeTypeIds = ["clothes", "jewellery", "skincare", "haircare", "shoes", "perfume", "home", "electronics", "other"] as const;
export type StoreTypeId = (typeof storeTypeIds)[number];

/** The looks a store can wear. What each one is, stands in packages/shared/src/storeLook.ts. */
export const storeLookIds = ["clean", "magazine", "fine", "soft", "bold", "warm"] as const;
export type StoreLookId = (typeof storeLookIds)[number];

const settingsSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      unique: true
    },
    storeName: { type: String, required: true, trim: true },
    storeTagline: { type: String, default: "", trim: true },
    storeDescription: { type: String, default: "", trim: true },
    storeEmail: { type: String, required: true, trim: true },
    storePhone: { type: String, default: "", trim: true },
    storeAddress: { type: String, default: "", trim: true },
    /** The number that the tax office gave the business, such as a VAT number. Printed on invoices. */
    taxNumber: { type: String, default: "", trim: true },
    supportEmail: { type: String, required: true, trim: true },
    logo: { type: String, default: "", trim: true },
    logoPublicId: { type: String, default: "", trim: true },
    favicon: { type: String, default: "", trim: true },
    faviconPublicId: { type: String, default: "", trim: true },
    headerLogoEnabled: { type: Boolean, default: true },
    headerStoreNameEnabled: { type: Boolean, default: true },
    headerSearchEnabled: { type: Boolean, default: true },
    headerAccountEnabled: { type: Boolean, default: true },
    headerWishlistEnabled: { type: Boolean, default: true },
    headerCartEnabled: { type: Boolean, default: true },
    headerCartLabel: { type: String, default: "Bag", trim: true },
    announcementBarEnabled: { type: Boolean, default: true },
    announcementText: { type: String, default: "", trim: true },
    announcementLinkLabel: { type: String, default: "", trim: true },
    announcementLinkUrl: { type: String, default: "", trim: true },
    storeType: { type: String, enum: storeTypeIds, default: "clothes", trim: true },
    storeLook: { type: String, enum: storeLookIds, default: "clean", trim: true },
    primaryColor: { type: String, required: true, trim: true },
    secondaryColor: { type: String, required: true, trim: true },
    // Empty means the store's name, and no description.
    metaTitle: { type: String, default: "", trim: true },
    metaDescription: { type: String, default: "", trim: true },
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
    /** The store can also be read in this one, at addresses that begin with "/ur" or "/ar". Empty: one language. */
    secondLanguage: { type: String, enum: ["", ...shopLanguageCodes], default: "" },
    deliveryFee: { type: Number, default: 0, min: 0 },
    freeDeliveryThreshold: { type: Number, default: 0, min: 0 },
    /** Off until the owner turns it on, so rules left over from setup never charge anybody. */
    taxEnabled: { type: Boolean, default: false },
    /** Lets customers order without an account. */
    guestCheckoutEnabled: { type: Boolean, default: true },
    /** Shoppers can say that an order is a gift, and write a card. */
    giftsEnabled: { type: Boolean, default: false },
    giftWrapEnabled: { type: Boolean, default: true },
    giftWrapPrice: { type: Number, default: 0, min: 0 },
    /** What the wrapping looks like, in the owner's words. */
    giftWrapText: { type: String, default: "", trim: true },
    /** Keeps the phone number with a bag at the checkout, so the shop can write once about a bag that was left. */
    bagRemindersEnabled: { type: Boolean, default: false },
    /** Set with the first gift card. Then the checkout asks for them too. */
    hasGiftCards: { type: Boolean, default: false },
    /** Which messages of the day the shop writes, and when. */
    dayMessages: {
      type: new Schema({ review: { type: Boolean, required: true }, reviewAfterDays: { type: Number, required: true, min: 1, max: 60 }, refill: { type: Boolean, required: true }, refillBeforeDays: { type: Number, required: true, min: 0, max: 30 }, thanks: { type: Boolean, required: true }, thanksAfterOrders: { type: Number, required: true, min: 1, max: 50 } }, { _id: false }),
      default: () => ({ ...firstDayMessageRules })
    },
    // Days after delivery in which shoppers may ask for a return. 0: they cannot ask online.
    returnDays: { type: Number, default: 0, min: 0, max: 90 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    cashOnDeliveryEnabled: { type: Boolean, default: true },
    onlinePaymentEnabled: { type: Boolean, default: false },
    bankTransferEnabled: { type: Boolean, default: false },
    /** The accounts shoppers send money to: banks and mobile wallets. */
    payTo: {
      type: [new Schema({ kind: { type: String, enum: payToKinds, required: true }, name: { type: String, required: true, trim: true }, title: { type: String, default: "", trim: true }, number: { type: String, required: true, trim: true } }, { _id: false })],
      default: []
    },
    /** One more sentence below the accounts. */
    payNote: { type: String, default: "", trim: true },
    /** The same in plain words, made from the two above. Bank transfer is not offered while this is empty. */
    bankTransferDetails: { type: String, default: "", trim: true },
    /** What the courier takes for one parcel, and for the way back when nobody takes it. Never for shoppers, so it is only read by name. */
    parcelCosts: { type: new Schema({ parcel: { type: Number, default: null, min: 0 }, back: { type: Number, default: null, min: 0 } }, { _id: false }), select: false },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, default: "", trim: true },
    isStoreActive: { type: Boolean, default: true },
    // For owners who advertise. Empty: nothing is loaded from these companies.
    metaPixelId: { type: String, default: "", trim: true },
    tiktokPixelId: { type: String, default: "", trim: true },
    googleAnalyticsId: { type: String, default: "", trim: true },
    askBeforeTracking: { type: Boolean, default: false },
    copyrightText: { type: String, default: "", trim: true },
    privacyPolicyUrl: { type: String, default: "", trim: true },
    termsAndConditionsUrl: { type: String, default: "", trim: true },
    returnPolicyUrl: { type: String, default: "", trim: true },
    productPageTemplate: { type: String, enum: ["balanced", "editorial", "compact"], default: "balanced", trim: true },
    productPageBreadcrumbStyle: { type: String, enum: ["minimal", "boutique", "editorial"], default: "minimal", trim: true },
    productPageMediaLayout: { type: String, enum: ["thumbs_left", "thumbs_bottom", "clean", "grid"], default: "thumbs_left", trim: true },
    productPageImageFit: { type: String, enum: ["cover", "contain"], default: "cover", trim: true },
    productPageImageAspectRatio: { type: String, enum: ["portrait", "square", "landscape", "natural"], default: "portrait", trim: true },
    productPageZoomMode: { type: String, enum: ["hover", "click", "disabled"], default: "hover", trim: true },
    productPageShowThumbnails: { type: Boolean, default: true },
    productPageBadgePosition: { type: String, enum: ["top_left", "top_right", "bottom_left", "bottom_right"], default: "top_left", trim: true },
    productPageMobileGalleryMode: { type: String, enum: ["thumbnails", "swipe_only"], default: "thumbnails", trim: true },
    productPageInfoStyle: { type: String, enum: ["clean", "card", "editorial"], default: "clean", trim: true },
    productPagePrimaryCtaLabel: { type: String, default: "Add to bag", trim: true },
    productPageShowBuyNow: { type: Boolean, default: true },
    productPageBuyNowLabel: { type: String, default: "Buy it now", trim: true },
    productPageShowWishlistButton: { type: Boolean, default: true },
    productPageWishlistLabel: { type: String, default: "Wishlist", trim: true },
    productPageShowQuantitySelector: { type: Boolean, default: true },
    productPageCartFeedbackStyle: { type: String, enum: ["inline", "toast", "redirect"], default: "inline", trim: true },
    productPageSoldOutLabel: { type: String, default: "Sold out", trim: true },
    productPageShowLowStockMessage: { type: Boolean, default: true },
    productPageLowStockThreshold: { type: Number, default: 5, min: 0 },
    productPagePurchaseButtonLayout: { type: String, enum: ["stacked", "inline"], default: "stacked", trim: true },
    productPagePurchaseButtonSize: { type: String, enum: ["compact", "standard", "large"], default: "standard", trim: true },
    productPageBackLinkLabel: { type: String, default: "Back to products", trim: true },
    productPageProductLabel: { type: String, default: "Product detail", trim: true },
    productPageRelatedTitle: { type: String, default: "You may also like", trim: true },
    productPageRelatedEyebrow: { type: String, default: "", trim: true },
    productPageRelatedDescription: { type: String, default: "", trim: true },
    productPageRelatedSource: { type: String, enum: ["same_category", "latest", "featured"], default: "same_category", trim: true },
    productPageRelatedLimit: { type: Number, default: 4, min: 1, max: 12 },
    productPageRelatedLayout: { type: String, enum: ["grid", "carousel"], default: "grid", trim: true },
    productPageRelatedDesktopColumns: { type: Number, default: 4, min: 2, max: 5 },
    productPageRelatedMobileColumns: { type: Number, default: 2, min: 1, max: 2 },
    productPageRelatedShowPrice: { type: Boolean, default: true },
    productPageRelatedShowWishlist: { type: Boolean, default: true },
    productPageRelatedShowViewAll: { type: Boolean, default: true },
    productPageStickyBuyEnabled: { type: Boolean, default: true },
    productPageShowTrustNotes: { type: Boolean, default: true },
    productPageShowRelatedProducts: { type: Boolean, default: true },
    productPageDefaultProductType: { type: String, enum: ["general", "clothing", "shoes", "handbag", "accessories"], default: "clothing", trim: true },
    productPageShowSizeGuide: { type: Boolean, default: true },
    productPageSizeGuideLabel: { type: String, default: "Size guide", trim: true },
    productPageSizeGuideUrl: { type: String, default: "", trim: true },
    productPageShowSku: { type: Boolean, default: true },
    productPageShowCategoryMeta: { type: Boolean, default: true },
    productPageShowTags: { type: Boolean, default: true },
    productPageShowCareInfo: { type: Boolean, default: true },
    productPageCareInfoTitle: { type: String, default: "Care instructions", trim: true },
    productPageCareInfoText: { type: String, default: "", trim: true },
    productPageShowShippingInfo: { type: Boolean, default: true },
    productPageShippingInfoTitle: { type: String, default: "", trim: true },
    productPageShippingInfoText: { type: String, default: "", trim: true },
    productPageShowAskQuestion: { type: Boolean, default: true },
    productPageTrustBlockLayout: { type: String, enum: ["compact", "cards", "inline"], default: "compact", trim: true },
    productPageTrustBlocks: { type: [productPageTrustBlockSchema], default: [] },
    productPageShowAttributes: { type: Boolean, default: true },
    productPageAttributesTitle: { type: String, default: "Specifications", trim: true },
    productPageAttributesDisplayMode: { type: String, enum: ["table", "stacked", "accordion"], default: "table", trim: true },
    productPageShowAttributeGroups: { type: Boolean, default: true },
    productPageShowVariantSummary: { type: Boolean, default: false },
    productPageVariantSummaryLabel: { type: String, default: "Selected options", trim: true },
    productPageMobileAttributesMode: { type: String, enum: ["accordion", "stacked"], default: "accordion", trim: true },
    productPageInfoBlocks: { type: [productInfoBlockSchema], default: [] },
    productPageInfoSections: { type: [productPageInfoSectionSchema], default: [] },
    // Set once an admin dismisses the dashboard's onboarding checklist.
    // Steps themselves are always derived live from real data (products,
    // categories, orders...) — this only remembers "stop showing the card,"
    // it is not itself a completion signal.
    onboardingDismissedAt: {
      type: Date,
      default: null
    },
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

settingsSchema.plugin(tenantScopePlugin);

export type Settings = InferSchemaType<typeof settingsSchema> & {
  _id: Types.ObjectId;
};

export const SettingsModel = model("Settings", settingsSchema);
