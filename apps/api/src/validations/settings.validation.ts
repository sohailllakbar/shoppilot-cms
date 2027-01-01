import { z } from "zod";
import { storeLookIds, storeTypeIds } from "../models/settings.model.js";
import { payToKinds } from "../utils/pay-to.js";
import { shopLanguageCodes } from "../utils/shop-language.js";

const optionalNonEmptyString = (message: string) => z.string().trim().min(1, message).optional();

const optionalString = z.string().trim().optional();

const optionalUrlOrEmpty = (message: string) =>
  z.string().trim().url(message).or(z.literal("")).optional();

const optionalUrlPathOrEmpty = (message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value), message)
    .optional();

const optionalEmailOrEmpty = (message: string) => z.string().trim().email(message).or(z.literal("")).optional();

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex color")
  .optional();

const socialLinksSchema = z
  .object({
    facebook: optionalUrlOrEmpty("Facebook URL must be valid"),
    instagram: optionalUrlOrEmpty("Instagram URL must be valid"),
    twitter: optionalUrlOrEmpty("Twitter URL must be valid"),
    linkedin: optionalUrlOrEmpty("LinkedIn URL must be valid"),
    youtube: optionalUrlOrEmpty("YouTube URL must be valid"),
    tiktok: optionalUrlOrEmpty("TikTok URL must be valid"),
    whatsapp: optionalString
  })
  .partial();

const productInfoBlockSchema = z.object({
  id: z.enum([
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
  ]),
  enabled: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
  customLabel: optionalString,
  settings: z.object({}).passthrough().optional()
});

const productPageInfoSectionSchema = z.object({
  id: z.enum(["description", "sizeGuide", "shipping", "returns", "care", "specifications", "faqs", "reviews", "dynamicAttributes"]),
  enabled: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
  label: optionalString,
  displayMode: z.enum(["accordion", "tabs", "stacked", "cards", "spec_table"]).optional(),
  defaultOpen: z.boolean().optional(),
  content: optionalString,
  settings: z.object({}).passthrough().optional()
});

const productPageTrustBlockSchema = z.object({
  id: z.enum(["delivery", "returns", "secureCheckout", "support", "guarantee", "payment"]),
  enabled: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
  title: optionalString,
  text: optionalString,
  icon: z.enum(["truck", "refresh", "shield", "support", "badge", "payment"]).optional(),
  settings: z.object({}).passthrough().optional()
});

export const updateSettingsSchema = z.object({
  body: z
    .object({
      storeName: optionalNonEmptyString("Store name cannot be empty"),
      storeTagline: optionalString,
      storeDescription: optionalString,
      storeEmail: optionalEmailOrEmpty("Store email must be a valid email address"),
      storePhone: optionalString,
      storeAddress: optionalString,
      taxNumber: z.string().trim().max(40, "A tax number has up to 40 letters and numbers").optional(),
      supportEmail: optionalEmailOrEmpty("Support email must be a valid email address"),
      logo: optionalUrlOrEmpty("Logo URL must be valid"),
      logoPublicId: optionalString,
      favicon: optionalUrlOrEmpty("Favicon URL must be valid"),
      faviconPublicId: optionalString,
      headerLogoEnabled: z.boolean().optional(),
      headerStoreNameEnabled: z.boolean().optional(),
      headerSearchEnabled: z.boolean().optional(),
      headerAccountEnabled: z.boolean().optional(),
      headerWishlistEnabled: z.boolean().optional(),
      headerCartEnabled: z.boolean().optional(),
      headerCartLabel: optionalString,
      announcementBarEnabled: z.boolean().optional(),
      announcementText: optionalString,
      announcementLinkLabel: optionalString,
      announcementLinkUrl: optionalUrlPathOrEmpty("Announcement link URL must be a valid URL or storefront path"),
      storeType: z.enum(storeTypeIds, { message: "Please choose what you sell from the list" }).optional(),
      storeLook: z.enum(storeLookIds, { message: "This look does not exist. Please choose one from the list" }).optional(),
      primaryColor: hexColorSchema,
      secondaryColor: hexColorSchema,
      metaTitle: optionalString,
      metaDescription: optionalString,
      metaKeywords: z.array(z.string().trim().min(1, "Meta keyword cannot be empty")).optional(),
      ogImage: optionalUrlOrEmpty("Open Graph image URL must be valid"),
      ogImagePublicId: optionalString,
      socialLinks: socialLinksSchema.optional(),
      currency: z.string().trim().min(1, "Currency cannot be empty").transform((value) => value.toUpperCase()).optional(),
      currencySymbol: optionalNonEmptyString("Currency symbol cannot be empty"),
      country: optionalString,
      timezone: optionalString,
      language: optionalNonEmptyString("Language cannot be empty"),
      secondLanguage: z.enum(["", ...shopLanguageCodes], { message: "Please choose the second language from the list" }).optional(),
      deliveryFee: z.number().min(0, "Delivery fee cannot be negative").optional(),
      freeDeliveryThreshold: z.number().min(0, "Free delivery threshold cannot be negative").optional(),
      taxEnabled: z.boolean().optional(),
      guestCheckoutEnabled: z.boolean().optional(),
      giftsEnabled: z.boolean().optional(),
      bagRemindersEnabled: z.boolean().optional(),
      dayMessages: z.object({
        review: z.boolean(),
        reviewAfterDays: z.number().int("Please use whole days").min(1, "Please wait at least one day after the delivery").max(60, "Please use up to 60 days"),
        refill: z.boolean(),
        refillBeforeDays: z.number().int("Please use whole days").min(0, "This cannot be less than 0").max(30, "Please use up to 30 days"),
        thanks: z.boolean(),
        thanksAfterOrders: z.number().int("Please use a whole number of orders").min(1, "Please use at least 1 order").max(50, "Please use up to 50 orders")
      }).optional(),
      giftWrapEnabled: z.boolean().optional(),
      giftWrapPrice: z.number().min(0, "The price of gift wrapping cannot be negative").optional(),
      giftWrapText: z.string().trim().max(160, "Please use up to 160 letters for the gift wrapping").optional(),
      returnDays: z.number().int("Return days must be a whole number").min(0, "Return days cannot be negative").max(90, "Return days can be at most 90").optional(),
      taxRate: z.number().min(0, "Tax rate cannot be negative").max(100, "Tax rate cannot be greater than 100").optional(),
      cashOnDeliveryEnabled: z.boolean().optional(),
      onlinePaymentEnabled: z.boolean().optional(),
      bankTransferEnabled: z.boolean().optional(),
      payTo: z.array(z.object({
        kind: z.enum(payToKinds),
        name: z.string().trim().min(1, "Which bank or wallet is it?").max(60, "The name of the bank is too long"),
        title: z.string().trim().max(80, "The name on the account is too long").optional().default(""),
        number: z.string().trim().min(4, "Please write the whole number of the account").max(60, "The number of the account is too long")
      })).max(6, "Up to 6 accounts are possible").optional(),
      payNote: z.string().trim().max(300, "Please use up to 300 letters below the accounts").optional(),
      bankTransferDetails: z.string().trim().max(600, "Bank details cannot be longer than 600 characters").optional(),
      maintenanceMode: z.boolean().optional(),
      maintenanceMessage: optionalString,
      isStoreActive: z.boolean().optional(),
      // These end up in the address of a script, so only the exact form of an id is let in.
      metaPixelId: z.string().trim().regex(/^(\d{10,20})?$/, "The Meta pixel id is a number of about 16 digits").optional(),
      tiktokPixelId: z.string().trim().regex(/^([A-Z0-9]{15,30})?$/, "The TikTok pixel id has about 20 capital letters and digits").optional(),
      googleAnalyticsId: z.string().trim().regex(/^(G-[A-Z0-9]{6,14})?$/, "The Google Analytics id starts with G-").optional(),
      askBeforeTracking: z.boolean().optional(),
      copyrightText: optionalString,
      privacyPolicyUrl: optionalUrlPathOrEmpty("Privacy policy URL must be a valid URL or storefront path"),
      termsAndConditionsUrl: optionalUrlPathOrEmpty("Terms and conditions URL must be a valid URL or storefront path"),
      returnPolicyUrl: optionalUrlPathOrEmpty("Return policy URL must be a valid URL or storefront path"),
      productPageTemplate: z.enum(["balanced", "editorial", "compact"]).optional(),
      productPageBreadcrumbStyle: z.enum(["minimal", "boutique", "editorial"]).optional(),
      productPageMediaLayout: z.enum(["thumbs_left", "thumbs_bottom", "clean", "grid"]).optional(),
      productPageImageFit: z.enum(["cover", "contain"]).optional(),
      productPageImageAspectRatio: z.enum(["portrait", "square", "landscape", "natural"]).optional(),
      productPageZoomMode: z.enum(["hover", "click", "disabled"]).optional(),
      productPageShowThumbnails: z.boolean().optional(),
      productPageBadgePosition: z.enum(["top_left", "top_right", "bottom_left", "bottom_right"]).optional(),
      productPageMobileGalleryMode: z.enum(["thumbnails", "swipe_only"]).optional(),
      productPageInfoStyle: z.enum(["clean", "card", "editorial"]).optional(),
      productPagePrimaryCtaLabel: optionalNonEmptyString("Primary CTA label cannot be empty"),
      productPageShowBuyNow: z.boolean().optional(),
      productPageBuyNowLabel: optionalNonEmptyString("Buy now label cannot be empty"),
      productPageShowWishlistButton: z.boolean().optional(),
      productPageWishlistLabel: optionalNonEmptyString("Wishlist label cannot be empty"),
      productPageShowQuantitySelector: z.boolean().optional(),
      productPageCartFeedbackStyle: z.enum(["inline", "toast", "redirect"]).optional(),
      productPageSoldOutLabel: optionalNonEmptyString("Sold-out label cannot be empty"),
      productPageShowLowStockMessage: z.boolean().optional(),
      productPageLowStockThreshold: z.number().int().min(0, "Low-stock threshold cannot be negative").optional(),
      productPagePurchaseButtonLayout: z.enum(["stacked", "inline"]).optional(),
      productPagePurchaseButtonSize: z.enum(["compact", "standard", "large"]).optional(),
      productPageBackLinkLabel: optionalNonEmptyString("Back link label cannot be empty"),
      productPageProductLabel: optionalString,
      productPageRelatedTitle: optionalString,
      productPageRelatedEyebrow: optionalString,
      productPageRelatedDescription: optionalString,
      productPageRelatedSource: z.enum(["same_category", "latest", "featured"]).optional(),
      productPageRelatedLimit: z.number().int().min(1).max(12).optional(),
      productPageRelatedLayout: z.enum(["grid", "carousel"]).optional(),
      productPageRelatedDesktopColumns: z.number().int().min(2).max(5).optional(),
      productPageRelatedMobileColumns: z.number().int().min(1).max(2).optional(),
      productPageRelatedShowPrice: z.boolean().optional(),
      productPageRelatedShowWishlist: z.boolean().optional(),
      productPageRelatedShowViewAll: z.boolean().optional(),
      productPageStickyBuyEnabled: z.boolean().optional(),
      productPageShowTrustNotes: z.boolean().optional(),
      productPageShowRelatedProducts: z.boolean().optional(),
      productPageDefaultProductType: z.enum(["general", "clothing", "shoes", "handbag", "accessories"]).optional(),
      productPageShowSizeGuide: z.boolean().optional(),
      productPageSizeGuideLabel: optionalString,
      productPageSizeGuideUrl: optionalUrlPathOrEmpty("Size guide URL must be a valid URL or storefront path"),
      productPageShowSku: z.boolean().optional(),
      productPageShowCategoryMeta: z.boolean().optional(),
      productPageShowTags: z.boolean().optional(),
      productPageShowCareInfo: z.boolean().optional(),
      productPageCareInfoTitle: optionalString,
      productPageCareInfoText: optionalString,
      productPageShowShippingInfo: z.boolean().optional(),
      productPageShippingInfoTitle: optionalString,
      productPageShippingInfoText: optionalString,
      productPageShowAskQuestion: z.boolean().optional(),
      productPageTrustBlockLayout: z.enum(["compact", "cards", "inline"]).optional(),
      productPageTrustBlocks: z.array(productPageTrustBlockSchema).optional(),
      productPageShowAttributes: z.boolean().optional(),
      productPageAttributesTitle: optionalString,
      productPageAttributesDisplayMode: z.enum(["table", "stacked", "accordion"]).optional(),
      productPageShowAttributeGroups: z.boolean().optional(),
      productPageShowVariantSummary: z.boolean().optional(),
      productPageVariantSummaryLabel: optionalString,
      productPageMobileAttributesMode: z.enum(["accordion", "stacked"]).optional(),
      productPageInfoBlocks: z.array(productInfoBlockSchema).optional(),
      productPageInfoSections: z.array(productPageInfoSectionSchema).optional()
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one settings field is required"
    })
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>["body"];
