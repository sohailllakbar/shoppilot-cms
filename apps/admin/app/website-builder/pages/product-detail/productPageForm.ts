import { ownWords } from "@shoppilot/shared";
import { BadgeCheck, Box, CircleDollarSign, Hash, Heart, MessageCircleQuestion, PackageCheck, Tag, Text, Type } from "lucide-react";
import type { StoreSettings } from "../../../settings/types";

export type Template = "balanced" | "editorial" | "compact";
export type BreadcrumbStyle = "minimal" | "boutique" | "editorial";
export type MediaLayout = "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
export type ImageFit = "cover" | "contain";
export type ImageAspectRatio = "portrait" | "square" | "landscape" | "natural";
export type ZoomMode = "hover" | "click" | "disabled";
export type BadgePosition = "top_left" | "top_right" | "bottom_left" | "bottom_right";
export type MobileGalleryMode = "thumbnails" | "swipe_only";
export type InfoStyle = "clean" | "card" | "editorial";
export type ProductType = "general" | "clothing" | "shoes" | "handbag" | "accessories";
export type AttributeDisplayMode = "table" | "stacked" | "accordion";
export type MobileAttributesMode = "accordion" | "stacked";
export type InfoSectionDisplayMode = "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
export type ProductPageInfoSectionId = "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";
export type ProductPageTrustBlockId = "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";
export type ProductPageTrustBlockIcon = "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
export type ProductPageTrustBlockLayout = "compact" | "cards" | "inline";
export type CartFeedbackStyle = "inline" | "toast" | "redirect";
export type PurchaseButtonLayout = "stacked" | "inline";
export type PurchaseButtonSize = "compact" | "standard" | "large";
export type RelatedSource = "same_category" | "latest" | "featured";
export type RelatedLayout = "grid" | "carousel";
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
  customLabel: string;
  settings?: Record<string, unknown>;
};

export type ProductPageInfoSection = {
  id: ProductPageInfoSectionId;
  enabled: boolean;
  order: number;
  label: string;
  displayMode: InfoSectionDisplayMode;
  defaultOpen: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

export type ProductPageTrustBlock = {
  id: ProductPageTrustBlockId;
  enabled: boolean;
  order: number;
  title: string;
  text: string;
  icon: ProductPageTrustBlockIcon;
  settings?: Record<string, unknown>;
};

export type ProductInfoBlockDefinition = {
  id: ProductInfoBlockId;
  title: string;
  description: string;
  defaultLabel: string;
  editableLabel: boolean;
  required?: boolean;
  icon: typeof Type;
};

export type ProductPageForm = {
  productPageTemplate: Template;
  productPageBreadcrumbStyle: BreadcrumbStyle;
  productPageMediaLayout: MediaLayout;
  productPageImageFit: ImageFit;
  productPageImageAspectRatio: ImageAspectRatio;
  productPageZoomMode: ZoomMode;
  productPageShowThumbnails: boolean;
  productPageBadgePosition: BadgePosition;
  productPageMobileGalleryMode: MobileGalleryMode;
  productPageInfoStyle: InfoStyle;
  productPagePrimaryCtaLabel: string;
  productPageShowBuyNow: boolean;
  productPageBuyNowLabel: string;
  productPageShowWishlistButton: boolean;
  productPageWishlistLabel: string;
  productPageShowQuantitySelector: boolean;
  productPageCartFeedbackStyle: CartFeedbackStyle;
  productPageSoldOutLabel: string;
  productPageShowLowStockMessage: boolean;
  productPageLowStockThreshold: number;
  productPagePurchaseButtonLayout: PurchaseButtonLayout;
  productPagePurchaseButtonSize: PurchaseButtonSize;
  productPageBackLinkLabel: string;
  productPageProductLabel: string;
  productPageRelatedTitle: string;
  productPageRelatedEyebrow: string;
  productPageRelatedDescription: string;
  productPageRelatedSource: RelatedSource;
  productPageRelatedLimit: number;
  productPageRelatedLayout: RelatedLayout;
  productPageRelatedDesktopColumns: number;
  productPageRelatedMobileColumns: number;
  productPageRelatedShowPrice: boolean;
  productPageRelatedShowWishlist: boolean;
  productPageRelatedShowViewAll: boolean;
  productPageStickyBuyEnabled: boolean;
  productPageShowTrustNotes: boolean;
  productPageShowRelatedProducts: boolean;
  productPageDefaultProductType: ProductType;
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
  productPageTrustBlockLayout: ProductPageTrustBlockLayout;
  productPageTrustBlocks: ProductPageTrustBlock[];
  productPageShowAttributes: boolean;
  productPageAttributesTitle: string;
  productPageAttributesDisplayMode: AttributeDisplayMode;
  productPageShowAttributeGroups: boolean;
  productPageShowVariantSummary: boolean;
  productPageVariantSummaryLabel: string;
  productPageMobileAttributesMode: MobileAttributesMode;
  productPageInfoBlocks: ProductInfoBlock[];
  productPageInfoSections: ProductPageInfoSection[];
};

/** Every list of defaults here matches what the API gives a new store (settings.service.ts). A test checks it. */
export const productInfoBlockDefinitions: ProductInfoBlockDefinition[] = [
  { id: "productLabel", title: "Product label", description: "A few words of your own above the name, such as New season. The standard words are not shown.", defaultLabel: "Product detail", editableLabel: true, icon: Tag },
  { id: "title", title: "Product title", description: "The product name from the catalog.", defaultLabel: "Product title", editableLabel: false, required: true, icon: Type },
  { id: "shortDescription", title: "Short description", description: "A compact product summary when available.", defaultLabel: "Short description", editableLabel: false, icon: Text },
  { id: "price", title: "Price", description: "Current price and compare-at price when discounted.", defaultLabel: "Price", editableLabel: false, required: true, icon: CircleDollarSign },
  { id: "discountBadge", title: "Discount badge", description: "Sale percentage badge shown only when a discount exists.", defaultLabel: "Save", editableLabel: true, icon: BadgeCheck },
  { id: "category", title: "Category", description: "Product category or collection context when available.", defaultLabel: "Category", editableLabel: true, icon: Box },
  { id: "stockStatus", title: "Stock status", description: "Availability or sold-out state.", defaultLabel: "Availability", editableLabel: true, icon: PackageCheck },
  { id: "wishlist", title: "Wishlist action", description: "Secondary save-for-later action.", defaultLabel: "Wishlist", editableLabel: true, icon: Heart },
  { id: "sku", title: "SKU", description: "Catalog SKU when the product has one.", defaultLabel: "SKU", editableLabel: true, icon: Hash },
  { id: "tags", title: "Tags", description: "Useful product tags from the catalog.", defaultLabel: "Tags", editableLabel: true, icon: Tag },
  { id: "supportLink", title: "Support link", description: "Ask about this product contact action.", defaultLabel: "Ask about this product", editableLabel: true, icon: MessageCircleQuestion }
];

export const defaultProductInfoBlocks = productInfoBlockDefinitions.map((block, index) => ({
  id: block.id,
  enabled: block.id !== "productLabel",
  order: index,
  customLabel: block.id === "productLabel" ? "" : block.defaultLabel,
  settings: {}
}));

export const infoSectionDefinitions: Array<{ id: ProductPageInfoSectionId; label: string; description: string; displayMode: InfoSectionDisplayMode }> = [
  { id: "description", label: "Description", description: "Main product description from the product catalog.", displayMode: "accordion" },
  { id: "sizeGuide", label: "Size guide", description: "Size help when the product has sizes or a size-guide URL.", displayMode: "accordion" },
  { id: "shipping", label: "Shipping", description: "Your real delivery price for each city, from Settings and Shipping. Your own text appears above it.", displayMode: "accordion" },
  { id: "returns", label: "Returns & exchange", description: "Your return days from Settings, and your own text. Hidden when both are empty.", displayMode: "accordion" },
  { id: "care", label: "Care instructions", description: "Care, material handling, warranty, or support notes.", displayMode: "accordion" },
  { id: "specifications", label: "Specifications", description: "Structured product attributes shown as a table or cards.", displayMode: "spec_table" },
  { id: "faqs", label: "FAQs", description: "Product or store questions when available.", displayMode: "accordion" },
  { id: "reviews", label: "Reviews", description: "Customer review entry point.", displayMode: "stacked" },
  { id: "dynamicAttributes", label: "Product attributes", description: "The same details as Specifications. Shown only when Specifications is off.", displayMode: "spec_table" }
];

export const defaultInfoSections: ProductPageInfoSection[] = infoSectionDefinitions.map((section, index) => ({
  id: section.id,
  enabled: section.id !== "faqs" && section.id !== "reviews",
  order: index,
  label: section.label,
  displayMode: section.displayMode,
  defaultOpen: section.id === "description",
  content: "",
  settings: {}
}));

/** These blocks write themselves from the store's settings while their text is empty. */
export const automaticTexts: Partial<Record<ProductPageTrustBlockId, string>> = {
  delivery: "Empty: your real delivery prices",
  returns: "Empty: your return days, hidden when you take no returns",
  payment: "Empty: the ways customers can pay you"
};

export const trustBlockDefinitions: Array<{ id: ProductPageTrustBlockId; title: string; text: string; icon: ProductPageTrustBlockIcon; enabled: boolean }> = [
  { id: "delivery", title: "Delivery", text: "", icon: "truck", enabled: true },
  { id: "returns", title: "Returns & exchange", text: "", icon: "refresh", enabled: true },
  { id: "secureCheckout", title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield", enabled: true },
  { id: "support", title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support", enabled: true },
  { id: "guarantee", title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge", enabled: false },
  { id: "payment", title: "Payment options", text: "", icon: "payment", enabled: true }
];

export const defaultTrustBlocks: ProductPageTrustBlock[] = trustBlockDefinitions.map((block, index) => ({
  ...block,
  order: index,
  settings: {}
}));

export const normalizeInfoSections = (sections: ProductPageInfoSection[] | undefined): ProductPageInfoSection[] => {
  const saved = new Map<ProductPageInfoSectionId, ProductPageInfoSection>();
  sections?.forEach((section) => {
    if (infoSectionDefinitions.some((definition) => definition.id === section.id)) saved.set(section.id, section);
  });

  return defaultInfoSections
    .map((section) => ({ ...section, ...saved.get(section.id), content: ownWords(saved.get(section.id)?.content) }))
    .sort((first, second) => first.order - second.order)
    .map((section, index) => ({ ...section, order: index }));
};

export const normalizeTrustBlocks = (
  blocks: ProductPageTrustBlock[] | undefined,
  legacy?: Partial<ProductPageForm | StoreSettings>
): ProductPageTrustBlock[] => {
  const saved = new Map<ProductPageTrustBlockId, ProductPageTrustBlock>();
  blocks?.forEach((block) => {
    if (trustBlockDefinitions.some((definition) => definition.id === block.id)) saved.set(block.id, block);
  });
  const hasSavedBlocks = Boolean(blocks?.length);

  return defaultTrustBlocks
    .map((block) => {
      const savedBlock = saved.get(block.id);
      const legacyEnabled =
        block.id === "delivery" ? legacy?.productPageShowShippingInfo !== false :
        block.id === "support" ? legacy?.productPageShowAskQuestion !== false :
        block.id === "guarantee" ? false :
        block.enabled;
      const legacyTitle =
        block.id === "delivery" ? ownWords(legacy?.productPageShippingInfoTitle) :
        block.id === "support" ? legacy?.productPageCareInfoTitle :
        undefined;
      const legacyText =
        block.id === "delivery" ? ownWords(legacy?.productPageShippingInfoText) :
        block.id === "support" ? legacy?.productPageCareInfoText :
        undefined;

      return {
        ...block,
        ...savedBlock,
        enabled: savedBlock?.enabled ?? (hasSavedBlocks ? block.enabled : legacyEnabled),
        title: savedBlock?.title || legacyTitle || block.title,
        text: ownWords(savedBlock?.text) || legacyText || block.text,
        icon: savedBlock?.icon || block.icon,
        settings: savedBlock?.settings ?? block.settings ?? {}
      };
    })
    .sort((first, second) => first.order - second.order)
    .map((block, order) => ({ ...block, order }));
};

export const productInfoBlockDefinitionMap = new Map(productInfoBlockDefinitions.map((block) => [block.id, block]));

export const defaultForm: ProductPageForm = {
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
  productPageRelatedEyebrow: "Complete the look",
  productPageRelatedDescription: "Explore pieces selected from the same collection or category.",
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
  productPageCareInfoText: "Follow the product label and handle delicate materials with care.",
  productPageShowShippingInfo: true,
  productPageShippingInfoTitle: "",
  productPageShippingInfoText: "",
  productPageShowAskQuestion: true,
  productPageTrustBlockLayout: "compact",
  productPageTrustBlocks: defaultTrustBlocks,
  productPageShowAttributes: true,
  productPageAttributesTitle: "Specifications",
  productPageAttributesDisplayMode: "table",
  productPageShowAttributeGroups: true,
  productPageShowVariantSummary: false,
  productPageVariantSummaryLabel: "Selected options",
  productPageMobileAttributesMode: "accordion",
  productPageInfoBlocks: defaultProductInfoBlocks,
  productPageInfoSections: defaultInfoSections
};

export const normalizeProductInfoBlocks = (
  blocks?: Array<Partial<ProductInfoBlock>> | null,
  legacy?: Partial<ProductPageForm | StoreSettings>
) => {
  const existing = new Map<ProductInfoBlockId, Partial<ProductInfoBlock>>();
  blocks?.forEach((block) => {
    if (block.id && productInfoBlockDefinitionMap.has(block.id)) existing.set(block.id, block);
  });

  const hasSavedBlocks = existing.size > 0;
  const normalized = productInfoBlockDefinitions.map((definition, index) => {
    const saved = existing.get(definition.id);
    const legacyEnabled =
      definition.id === "sku" ? legacy?.productPageShowSku !== false :
      definition.id === "category" ? legacy?.productPageShowCategoryMeta !== false :
      definition.id === "tags" ? legacy?.productPageShowTags !== false :
      definition.id === "supportLink" ? legacy?.productPageShowAskQuestion !== false :
      true;
    const legacyLabel =
      definition.id === "productLabel" ? legacy?.productPageProductLabel :
      definition.id === "wishlist" ? legacy?.productPageWishlistLabel :
      undefined;

    return {
      id: definition.id,
      enabled: definition.required ? true : saved?.enabled ?? (hasSavedBlocks ? true : legacyEnabled),
      order: typeof saved?.order === "number" ? saved.order : index,
      customLabel: saved?.customLabel ?? legacyLabel ?? definition.defaultLabel,
      settings: saved?.settings ?? {}
    };
  });

  return normalized
    .sort((first, second) => first.order - second.order)
    .map((block, index) => ({ ...block, order: index }));
};

export const toForm = (settings: StoreSettings | null): ProductPageForm => ({
  ...defaultForm,
  productPageTemplate: settings?.productPageTemplate ?? defaultForm.productPageTemplate,
  productPageBreadcrumbStyle: settings?.productPageBreadcrumbStyle ?? defaultForm.productPageBreadcrumbStyle,
  productPageMediaLayout: settings?.productPageMediaLayout ?? defaultForm.productPageMediaLayout,
  productPageImageFit: settings?.productPageImageFit ?? defaultForm.productPageImageFit,
  productPageImageAspectRatio: settings?.productPageImageAspectRatio ?? defaultForm.productPageImageAspectRatio,
  productPageZoomMode: settings?.productPageZoomMode ?? defaultForm.productPageZoomMode,
  productPageShowThumbnails: settings?.productPageShowThumbnails ?? defaultForm.productPageShowThumbnails,
  productPageBadgePosition: settings?.productPageBadgePosition ?? defaultForm.productPageBadgePosition,
  productPageMobileGalleryMode: settings?.productPageMobileGalleryMode ?? defaultForm.productPageMobileGalleryMode,
  productPageInfoStyle: settings?.productPageInfoStyle ?? defaultForm.productPageInfoStyle,
  productPagePrimaryCtaLabel: settings?.productPagePrimaryCtaLabel ?? defaultForm.productPagePrimaryCtaLabel,
  productPageShowBuyNow: settings?.productPageShowBuyNow ?? defaultForm.productPageShowBuyNow,
  productPageBuyNowLabel: settings?.productPageBuyNowLabel ?? defaultForm.productPageBuyNowLabel,
  productPageShowWishlistButton: settings?.productPageShowWishlistButton ?? defaultForm.productPageShowWishlistButton,
  productPageWishlistLabel: settings?.productPageWishlistLabel ?? defaultForm.productPageWishlistLabel,
  productPageShowQuantitySelector: settings?.productPageShowQuantitySelector ?? defaultForm.productPageShowQuantitySelector,
  productPageCartFeedbackStyle: settings?.productPageCartFeedbackStyle ?? defaultForm.productPageCartFeedbackStyle,
  productPageSoldOutLabel: settings?.productPageSoldOutLabel ?? defaultForm.productPageSoldOutLabel,
  productPageShowLowStockMessage: settings?.productPageShowLowStockMessage ?? defaultForm.productPageShowLowStockMessage,
  productPageLowStockThreshold: settings?.productPageLowStockThreshold ?? defaultForm.productPageLowStockThreshold,
  productPagePurchaseButtonLayout: settings?.productPagePurchaseButtonLayout ?? defaultForm.productPagePurchaseButtonLayout,
  productPagePurchaseButtonSize: settings?.productPagePurchaseButtonSize ?? defaultForm.productPagePurchaseButtonSize,
  productPageBackLinkLabel: settings?.productPageBackLinkLabel ?? defaultForm.productPageBackLinkLabel,
  productPageProductLabel: settings?.productPageProductLabel ?? defaultForm.productPageProductLabel,
  productPageRelatedTitle: settings?.productPageRelatedTitle ?? defaultForm.productPageRelatedTitle,
  productPageRelatedEyebrow: settings?.productPageRelatedEyebrow ?? defaultForm.productPageRelatedEyebrow,
  productPageRelatedDescription: settings?.productPageRelatedDescription ?? defaultForm.productPageRelatedDescription,
  productPageRelatedSource: settings?.productPageRelatedSource ?? defaultForm.productPageRelatedSource,
  productPageRelatedLimit: settings?.productPageRelatedLimit ?? defaultForm.productPageRelatedLimit,
  productPageRelatedLayout: settings?.productPageRelatedLayout ?? defaultForm.productPageRelatedLayout,
  productPageRelatedDesktopColumns: settings?.productPageRelatedDesktopColumns ?? defaultForm.productPageRelatedDesktopColumns,
  productPageRelatedMobileColumns: settings?.productPageRelatedMobileColumns ?? defaultForm.productPageRelatedMobileColumns,
  productPageRelatedShowPrice: settings?.productPageRelatedShowPrice ?? defaultForm.productPageRelatedShowPrice,
  productPageRelatedShowWishlist: settings?.productPageRelatedShowWishlist ?? defaultForm.productPageRelatedShowWishlist,
  productPageRelatedShowViewAll: settings?.productPageRelatedShowViewAll ?? defaultForm.productPageRelatedShowViewAll,
  productPageStickyBuyEnabled: settings?.productPageStickyBuyEnabled ?? defaultForm.productPageStickyBuyEnabled,
  productPageShowTrustNotes: settings?.productPageShowTrustNotes ?? defaultForm.productPageShowTrustNotes,
  productPageShowRelatedProducts: settings?.productPageShowRelatedProducts ?? defaultForm.productPageShowRelatedProducts,
  productPageDefaultProductType: settings?.productPageDefaultProductType ?? defaultForm.productPageDefaultProductType,
  productPageShowSizeGuide: settings?.productPageShowSizeGuide ?? defaultForm.productPageShowSizeGuide,
  productPageSizeGuideLabel: settings?.productPageSizeGuideLabel ?? defaultForm.productPageSizeGuideLabel,
  productPageSizeGuideUrl: settings?.productPageSizeGuideUrl ?? defaultForm.productPageSizeGuideUrl,
  productPageShowSku: settings?.productPageShowSku ?? defaultForm.productPageShowSku,
  productPageShowCategoryMeta: settings?.productPageShowCategoryMeta ?? defaultForm.productPageShowCategoryMeta,
  productPageShowTags: settings?.productPageShowTags ?? defaultForm.productPageShowTags,
  productPageShowCareInfo: settings?.productPageShowCareInfo ?? defaultForm.productPageShowCareInfo,
  productPageCareInfoTitle: settings?.productPageCareInfoTitle ?? defaultForm.productPageCareInfoTitle,
  productPageCareInfoText: settings?.productPageCareInfoText ?? defaultForm.productPageCareInfoText,
  productPageShowShippingInfo: settings?.productPageShowShippingInfo ?? defaultForm.productPageShowShippingInfo,
  productPageShippingInfoTitle: ownWords(settings?.productPageShippingInfoTitle),
  productPageShippingInfoText: ownWords(settings?.productPageShippingInfoText),
  productPageShowAskQuestion: settings?.productPageShowAskQuestion ?? defaultForm.productPageShowAskQuestion,
  productPageTrustBlockLayout: settings?.productPageTrustBlockLayout ?? defaultForm.productPageTrustBlockLayout,
  productPageTrustBlocks: normalizeTrustBlocks(settings?.productPageTrustBlocks as ProductPageTrustBlock[] | undefined, settings ?? defaultForm),
  productPageShowAttributes: settings?.productPageShowAttributes ?? defaultForm.productPageShowAttributes,
  productPageAttributesTitle: settings?.productPageAttributesTitle ?? defaultForm.productPageAttributesTitle,
  productPageAttributesDisplayMode: settings?.productPageAttributesDisplayMode ?? defaultForm.productPageAttributesDisplayMode,
  productPageShowAttributeGroups: settings?.productPageShowAttributeGroups ?? defaultForm.productPageShowAttributeGroups,
  productPageShowVariantSummary: settings?.productPageShowVariantSummary ?? defaultForm.productPageShowVariantSummary,
  productPageVariantSummaryLabel: settings?.productPageVariantSummaryLabel ?? defaultForm.productPageVariantSummaryLabel,
  productPageMobileAttributesMode: settings?.productPageMobileAttributesMode ?? defaultForm.productPageMobileAttributesMode,
  productPageInfoBlocks: normalizeProductInfoBlocks(settings?.productPageInfoBlocks, settings ?? defaultForm),
  productPageInfoSections: normalizeInfoSections(settings?.productPageInfoSections as ProductPageInfoSection[] | undefined)
});

export const serialize = (form: ProductPageForm) => JSON.stringify({
  ...form,
  productPageInfoBlocks: normalizeProductInfoBlocks(form.productPageInfoBlocks, form),
  productPageTrustBlocks: normalizeTrustBlocks(form.productPageTrustBlocks, form)
});
