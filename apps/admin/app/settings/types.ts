import type { PayToAccount } from "@shoppilot/shared";

export type SocialLinks = {
  facebook: string;
  instagram: string;
  twitter: string;
  linkedin: string;
  youtube: string;
  tiktok: string;
  whatsapp: string;
};

export type ProductInfoBlockId =
  | "productLabel"
  | "title"
  | "shortDescription"
  | "price"
  | "discountBadge"
  | "category"
  | "sku"
  | "tags"
  | "stockStatus"
  | "wishlist"
  | "supportLink";

export type ProductInfoBlock = {
  id: ProductInfoBlockId;
  enabled: boolean;
  order: number;
  customLabel?: string;
  settings?: Record<string, unknown>;
};

export type ProductPageInfoSectionId =
  | "description"
  | "sizeGuide"
  | "shipping"
  | "returns"
  | "care"
  | "specifications"
  | "faqs"
  | "reviews"
  | "dynamicAttributes";

export type ProductPageInfoSection = {
  id: ProductPageInfoSectionId;
  enabled: boolean;
  order: number;
  label: string;
  displayMode: "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
  defaultOpen: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

export type ProductPageTrustBlockId = "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";

export type ProductPageTrustBlock = {
  id: ProductPageTrustBlockId;
  enabled: boolean;
  order: number;
  title: string;
  text: string;
  icon: "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
  settings?: Record<string, unknown>;
};

export type StoreSettings = {
  _id: string;
  storeId: string;
  storeName: string;
  storeTagline: string;
  storeDescription: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
  /** The number that the tax office gave the business. It stands on invoices. */
  taxNumber?: string;
  supportEmail: string;
  logo: string;
  logoPublicId: string;
  favicon: string;
  faviconPublicId: string;
  headerLogoEnabled: boolean;
  headerStoreNameEnabled: boolean;
  headerSearchEnabled: boolean;
  headerAccountEnabled: boolean;
  headerWishlistEnabled: boolean;
  headerCartEnabled: boolean;
  headerCartLabel: string;
  announcementBarEnabled: boolean;
  announcementText: string;
  announcementLinkLabel: string;
  announcementLinkUrl: string;
  storeType?: string;
  storeLook?: string;
  primaryColor: string;
  secondaryColor: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
  ogImage: string;
  ogImagePublicId: string;
  socialLinks: SocialLinks;
  currency: string;
  currencySymbol: string;
  country: string;
  timezone: string;
  language: string;
  secondLanguage?: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  taxRate: number;
  cashOnDeliveryEnabled: boolean;
  onlinePaymentEnabled: boolean;
  bankTransferEnabled: boolean;
  metaPixelId?: string;
  tiktokPixelId?: string;
  googleAnalyticsId?: string;
  askBeforeTracking?: boolean;
  bankTransferDetails?: string;
  payTo?: PayToAccount[];
  payNote?: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  isStoreActive: boolean;
  guestCheckoutEnabled: boolean;
  bagRemindersEnabled?: boolean;
  giftsEnabled?: boolean;
  giftWrapEnabled?: boolean;
  giftWrapPrice?: number;
  giftWrapText?: string;
  returnDays: number;
  copyrightText: string;
  privacyPolicyUrl: string;
  termsAndConditionsUrl: string;
  returnPolicyUrl: string;
  productPageTemplate: "balanced" | "editorial" | "compact";
  productPageBreadcrumbStyle: "minimal" | "boutique" | "editorial";
  productPageMediaLayout: "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
  productPageImageFit: "cover" | "contain";
  productPageImageAspectRatio: "portrait" | "square" | "landscape" | "natural";
  productPageZoomMode: "hover" | "click" | "disabled";
  productPageShowThumbnails: boolean;
  productPageBadgePosition: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  productPageMobileGalleryMode: "thumbnails" | "swipe_only";
  productPageInfoStyle: "clean" | "card" | "editorial";
  productPagePrimaryCtaLabel: string;
  productPageShowBuyNow: boolean;
  productPageBuyNowLabel: string;
  productPageShowWishlistButton: boolean;
  productPageWishlistLabel: string;
  productPageShowQuantitySelector: boolean;
  productPageCartFeedbackStyle: "inline" | "toast" | "redirect";
  productPageSoldOutLabel: string;
  productPageShowLowStockMessage: boolean;
  productPageLowStockThreshold: number;
  productPagePurchaseButtonLayout: "stacked" | "inline";
  productPagePurchaseButtonSize: "compact" | "standard" | "large";
  productPageBackLinkLabel: string;
  productPageProductLabel: string;
  productPageRelatedTitle: string;
  productPageRelatedEyebrow: string;
  productPageRelatedDescription: string;
  productPageRelatedSource: "same_category" | "latest" | "featured";
  productPageRelatedLimit: number;
  productPageRelatedLayout: "grid" | "carousel";
  productPageRelatedDesktopColumns: number;
  productPageRelatedMobileColumns: number;
  productPageRelatedShowPrice: boolean;
  productPageRelatedShowWishlist: boolean;
  productPageRelatedShowViewAll: boolean;
  productPageStickyBuyEnabled: boolean;
  productPageShowTrustNotes: boolean;
  productPageShowRelatedProducts: boolean;
  productPageDefaultProductType: "general" | "clothing" | "shoes" | "handbag" | "accessories";
  productPageShowSizeGuide: boolean;
  productPageSizeGuideLabel: string;
  productPageSizeGuideUrl: string;
  productPageShowSku: boolean;
  productPageShowCategoryMeta: boolean;
  productPageShowTags: boolean;
  productPageShowCareInfo: boolean;
  productPageCareInfoTitle: string;
  productPageCareInfoText: string;
  productPageShowShippingInfo: boolean;
  productPageShippingInfoTitle: string;
  productPageShippingInfoText: string;
  productPageShowAskQuestion: boolean;
  productPageTrustBlockLayout: "compact" | "cards" | "inline";
  productPageTrustBlocks: ProductPageTrustBlock[];
  productPageShowAttributes: boolean;
  productPageAttributesTitle: string;
  productPageAttributesDisplayMode: "table" | "stacked" | "accordion";
  productPageShowAttributeGroups: boolean;
  productPageShowVariantSummary: boolean;
  productPageVariantSummaryLabel: string;
  productPageMobileAttributesMode: "accordion" | "stacked";
  productPageInfoBlocks: ProductInfoBlock[];
  productPageInfoSections: ProductPageInfoSection[];
  createdAt: string;
  updatedAt: string;
};

export type SettingsResponse = {
  settings: StoreSettings;
};
