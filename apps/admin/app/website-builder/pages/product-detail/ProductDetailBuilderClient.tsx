"use client";

import {
  BadgeCheck,
  Box,
  ChevronDown,
  CircleDollarSign,
  GalleryVertical,
  Hash,
  Heart,
  Info,
  Layers3,
  LayoutDashboard,
  MessageCircleQuestion,
  Monitor,
  PackageCheck,
  PanelRight,
  RotateCcw,
  Save,
  Settings2,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Tag,
  Tablet,
  Text,
  Truck,
  Type,
  WandSparkles
} from "lucide-react";
import { ownWords } from "@shoppilot/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { AuthGuard } from "../../../components/AuthGuard";
import { apiFetch } from "../../../lib/api";
import type { SettingsResponse, StoreSettings } from "../../../settings/types";

type Template = "balanced" | "editorial" | "compact";
type BreadcrumbStyle = "minimal" | "boutique" | "editorial";
type MediaLayout = "thumbs_left" | "thumbs_bottom" | "clean";
type ImageFit = "cover" | "contain";
type ImageAspectRatio = "portrait" | "square" | "landscape" | "natural";
type ZoomMode = "hover" | "click" | "disabled";
type BadgePosition = "top_left" | "top_right" | "bottom_left" | "bottom_right";
type MobileGalleryMode = "thumbnails" | "swipe_only";
type InfoStyle = "clean" | "card" | "editorial";
type ProductType = "general" | "clothing" | "shoes" | "handbag" | "accessories";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type SampleProfile = "fashion" | "electronics" | "home" | "simple" | "variants";
type AttributeDisplayMode = "table" | "stacked" | "accordion";
type MobileAttributesMode = "accordion" | "stacked";
type InfoSectionDisplayMode = "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
type ProductPageInfoSectionId = "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";
type ProductPageTrustBlockId = "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";
type ProductPageTrustBlockIcon = "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
type ProductPageTrustBlockLayout = "compact" | "cards" | "inline";
type CartFeedbackStyle = "inline" | "toast" | "redirect";
type PurchaseButtonLayout = "stacked" | "inline";
type PurchaseButtonSize = "compact" | "standard" | "large";
type RelatedSource = "same_category" | "latest" | "featured";
type RelatedLayout = "grid" | "carousel";
type ProductInfoBlockId =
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

type ProductInfoBlock = {
  id: ProductInfoBlockId;
  enabled: boolean;
  order: number;
  customLabel: string;
  settings?: Record<string, unknown>;
};

type ProductPageInfoSection = {
  id: ProductPageInfoSectionId;
  enabled: boolean;
  order: number;
  label: string;
  displayMode: InfoSectionDisplayMode;
  defaultOpen: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

type ProductPageTrustBlock = {
  id: ProductPageTrustBlockId;
  enabled: boolean;
  order: number;
  title: string;
  text: string;
  icon: ProductPageTrustBlockIcon;
  settings?: Record<string, unknown>;
};

type ProductInfoBlockDefinition = {
  id: ProductInfoBlockId;
  title: string;
  description: string;
  defaultLabel: string;
  editableLabel: boolean;
  required?: boolean;
  icon: typeof Type;
};

type ProductPageForm = {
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

const productInfoBlockDefinitions: ProductInfoBlockDefinition[] = [
  { id: "productLabel", title: "Product label", description: "Small eyebrow text above the product name.", defaultLabel: "Product detail", editableLabel: true, icon: Tag },
  { id: "title", title: "Product title", description: "The product name from the catalog.", defaultLabel: "Product title", editableLabel: false, required: true, icon: Type },
  { id: "shortDescription", title: "Short description", description: "A compact product summary when available.", defaultLabel: "Short description", editableLabel: false, icon: Text },
  { id: "price", title: "Price", description: "Current price and compare-at price when discounted.", defaultLabel: "Price", editableLabel: false, required: true, icon: CircleDollarSign },
  { id: "discountBadge", title: "Discount badge", description: "Sale percentage badge shown only when a discount exists.", defaultLabel: "Save", editableLabel: true, icon: BadgeCheck },
  { id: "category", title: "Category", description: "Product category or collection context when available.", defaultLabel: "Category", editableLabel: true, icon: Box },
  { id: "sku", title: "SKU", description: "Catalog SKU when the product has one.", defaultLabel: "SKU", editableLabel: true, icon: Hash },
  { id: "tags", title: "Tags", description: "Useful product tags from the catalog.", defaultLabel: "Tags", editableLabel: true, icon: Tag },
  { id: "stockStatus", title: "Stock status", description: "Availability or sold-out state.", defaultLabel: "Availability", editableLabel: true, icon: PackageCheck },
  { id: "wishlist", title: "Wishlist action", description: "Secondary save-for-later action.", defaultLabel: "Wishlist", editableLabel: true, icon: Heart },
  { id: "supportLink", title: "Support link", description: "Ask about this product contact action.", defaultLabel: "Ask about this product", editableLabel: true, icon: MessageCircleQuestion }
];

const defaultProductInfoBlocks = productInfoBlockDefinitions.map((block, index) => ({
  id: block.id,
  enabled: true,
  order: index,
  customLabel: block.defaultLabel,
  settings: {}
}));

const infoSectionDefinitions: Array<{ id: ProductPageInfoSectionId; label: string; description: string; displayMode: InfoSectionDisplayMode }> = [
  { id: "description", label: "Description", description: "Main product description from the product catalog.", displayMode: "accordion" },
  { id: "sizeGuide", label: "Size guide", description: "Size help when the product has sizes or a size-guide URL.", displayMode: "accordion" },
  { id: "shipping", label: "Shipping", description: "Your real delivery price for each city, from Settings and Shipping. Your own text appears above it.", displayMode: "accordion" },
  { id: "returns", label: "Returns & exchange", description: "Your return days from Settings, and your own text. Hidden when both are empty.", displayMode: "accordion" },
  { id: "care", label: "Care instructions", description: "Care, material handling, warranty, or support notes.", displayMode: "accordion" },
  { id: "specifications", label: "Specifications", description: "Structured product attributes shown as a table or cards.", displayMode: "spec_table" },
  { id: "faqs", label: "FAQs", description: "Product or store questions when available.", displayMode: "accordion" },
  { id: "reviews", label: "Reviews", description: "Customer review entry point.", displayMode: "stacked" },
  { id: "dynamicAttributes", label: "Dynamic attributes", description: "Flexible category/product attributes from Product Attributes v2.", displayMode: "spec_table" }
];

const defaultInfoSections: ProductPageInfoSection[] = infoSectionDefinitions.map((section, index) => ({
  id: section.id,
  enabled: ["description", "shipping", "returns", "care", "specifications", "dynamicAttributes"].includes(section.id),
  order: index,
  label: section.label,
  displayMode: section.displayMode,
  defaultOpen: section.id === "description",
  content: "",
  settings: {}
}));

/** These blocks write themselves from the store's settings while their text is empty. */
const automaticTexts: Partial<Record<ProductPageTrustBlockId, string>> = {
  delivery: "Empty: your real delivery prices",
  returns: "Empty: your return days, hidden when you take no returns",
  payment: "Empty: the ways customers can pay you"
};

const trustBlockDefinitions: Array<{ id: ProductPageTrustBlockId; title: string; text: string; icon: ProductPageTrustBlockIcon; enabled: boolean }> = [
  { id: "delivery", title: "Delivery", text: "", icon: "truck", enabled: true },
  { id: "returns", title: "Returns & exchange", text: "", icon: "refresh", enabled: true },
  { id: "secureCheckout", title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield", enabled: true },
  { id: "support", title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support", enabled: true },
  { id: "guarantee", title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge", enabled: false },
  { id: "payment", title: "Payment options", text: "", icon: "payment", enabled: true }
];

const defaultTrustBlocks: ProductPageTrustBlock[] = trustBlockDefinitions.map((block, index) => ({
  ...block,
  order: index,
  settings: {}
}));

const normalizeInfoSections = (sections: ProductPageInfoSection[] | undefined): ProductPageInfoSection[] => {
  const saved = new Map<ProductPageInfoSectionId, ProductPageInfoSection>();
  sections?.forEach((section) => {
    if (infoSectionDefinitions.some((definition) => definition.id === section.id)) saved.set(section.id, section);
  });

  return defaultInfoSections
    .map((section) => ({ ...section, ...saved.get(section.id), content: ownWords(saved.get(section.id)?.content) }))
    .sort((first, second) => first.order - second.order)
    .map((section, index) => ({ ...section, order: index }));
};

const normalizeTrustBlocks = (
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

const productInfoBlockDefinitionMap = new Map(productInfoBlockDefinitions.map((block) => [block.id, block]));

const defaultForm: ProductPageForm = {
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
  productPageShowVariantSummary: true,
  productPageVariantSummaryLabel: "Selected options",
  productPageMobileAttributesMode: "accordion",
  productPageInfoBlocks: defaultProductInfoBlocks,
  productPageInfoSections: defaultInfoSections
};

const sectionLinks = [
  { id: "style", label: "Page Style", icon: LayoutDashboard },
  { id: "gallery", label: "Product Gallery", icon: GalleryVertical },
  { id: "information", label: "Product Information", icon: Info },
  { id: "purchase", label: "Purchase Experience", icon: ShoppingBag },
  { id: "options", label: "Product Options", icon: SlidersHorizontal },
  { id: "attributes", label: "Attributes & Variants", icon: Layers3 },
  { id: "trust", label: "Trust and Delivery", icon: Truck },
  { id: "sections", label: "Information Sections", icon: Layers3 },
  { id: "related", label: "Related Products", icon: PackageCheck },
  { id: "mobile", label: "Mobile Experience", icon: Smartphone },
  { id: "advanced", label: "Advanced Settings", icon: Settings2 }
];

const storefrontPreviewPath = "/products/structured-mini-crossbody-bag";
const storefrontPreviewBaseUrl = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000"
).replace(/\/$/, "");
const storefrontPreviewUrl = `${storefrontPreviewBaseUrl}${storefrontPreviewPath}`;

const styleOptions: Array<{ id: Template; title: string; description: string }> = [
  { id: "balanced", title: "Classic", description: "Balanced product media and buying column for most stores." },
  { id: "editorial", title: "Editorial", description: "Larger gallery presence for visual catalogs and premium brands." },
  { id: "compact", title: "Minimal", description: "Tighter content layout for practical retail and smaller catalogs." }
];

const productTypes: Array<{ id: ProductType; title: string; description: string; fields: Partial<ProductPageForm> }> = [
  {
    id: "general",
    title: "Mixed fashion",
    description: "Safe defaults for boutiques with clothing, shoes, bags, and accessories.",
    fields: { productPageDefaultProductType: "general", productPageShowSizeGuide: false, productPageShowCareInfo: false, productPageShowShippingInfo: true }
  },
  {
    id: "clothing",
    title: "Fashion",
    description: "Size, color, fit help, care, returns, and support.",
    fields: {
      productPageDefaultProductType: "clothing",
      productPageShowSizeGuide: true,
      productPageSizeGuideLabel: "Size guide",
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Care instructions",
      productPageCareInfoText: "Follow the product label and handle delicate materials with care.",
      productPageShowShippingInfo: true
    }
  },
  {
    id: "shoes",
    title: "Shoes",
    description: "Shoe sizing, color options, fit support, and delivery.",
    fields: {
      productPageDefaultProductType: "shoes",
      productPageShowSizeGuide: true,
      productPageSizeGuideLabel: "Shoe size guide",
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Fit and care",
      productPageCareInfoText: "Check the size guide before ordering and clean according to the material."
    }
  },
  {
    id: "handbag",
    title: "Bags and accessories",
    description: "Color, product notes, material care, and support.",
    fields: {
      productPageDefaultProductType: "handbag",
      productPageShowSizeGuide: false,
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Material and care",
      productPageCareInfoText: "Store carefully and avoid overloading delicate straps, trims, and hardware."
    }
  },
  {
    id: "accessories",
    title: "Jewellery / cosmetics",
    description: "Simple options, care text, delivery, and support.",
    fields: {
      productPageDefaultProductType: "accessories",
      productPageShowSizeGuide: false,
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Product care",
      productPageCareInfoText: "Keep the item dry, clean, and stored safely when not in use."
    }
  }
];

type SampleAttribute = {
  group: string;
  label: string;
  value: string;
};

const samples: Record<SampleProfile, { title: string; category: string; price: string; compareAtPrice: string; description: string; sku: string; stockLabel: string; discountLabel: string; sizes: string[]; colors: string[]; tags: string[]; selectedOptions: string[]; attributes: SampleAttribute[] }> = {
  fashion: {
    title: "Essential everyday jacket",
    category: "Outerwear",
    price: "Rs 6,800",
    compareAtPrice: "Rs 8,200",
    description: "A clean sample product used only to preview the global product-page structure.",
    sku: "FAS-JKT-108",
    stockLabel: "18 in stock",
    discountLabel: "17% off",
    sizes: ["S", "M", "L"],
    colors: ["Black", "Sand"],
    tags: ["new", "featured"],
    selectedOptions: ["Size M", "Black"],
    attributes: [
      { group: "Fit", label: "Material", value: "Cotton twill blend" },
      { group: "Fit", label: "Fit", value: "Relaxed everyday fit" },
      { group: "Care", label: "Care", value: "Cold wash, line dry" }
    ]
  },
  electronics: {
    title: "Wireless audio speaker",
    category: "Electronics",
    price: "Rs 12,500",
    compareAtPrice: "",
    description: "A tech sample to confirm this builder is not locked to fashion-only pages.",
    sku: "AUD-SPK-220",
    stockLabel: "7 in stock",
    discountLabel: "",
    sizes: [],
    colors: ["Graphite"],
    tags: ["portable", "bluetooth"],
    selectedOptions: ["Graphite"],
    attributes: [
      { group: "Technical", label: "Battery", value: "Up to 12 hours" },
      { group: "Technical", label: "Connectivity", value: "Bluetooth and AUX" },
      { group: "Box", label: "Included", value: "Speaker and charging cable" }
    ]
  },
  home: {
    title: "Textured ceramic table lamp",
    category: "Home decor",
    price: "Rs 9,200",
    compareAtPrice: "Rs 10,000",
    description: "A home product sample with metadata, delivery, and product information blocks.",
    sku: "HOM-LMP-044",
    stockLabel: "4 in stock",
    discountLabel: "8% off",
    sizes: [],
    colors: ["Ivory", "Clay"],
    tags: ["home", "lighting"],
    selectedOptions: ["Ivory"],
    attributes: [
      { group: "Dimensions", label: "Height", value: "42 cm" },
      { group: "Dimensions", label: "Shade width", value: "28 cm" },
      { group: "Material", label: "Base", value: "Ceramic" }
    ]
  },
  simple: {
    title: "Digital styling guide",
    category: "Digital product",
    price: "Rs 1,500",
    compareAtPrice: "",
    description: "A simple product without physical variants.",
    sku: "",
    stockLabel: "Available",
    discountLabel: "",
    sizes: [],
    colors: [],
    tags: ["digital"],
    selectedOptions: [],
    attributes: [
      { group: "Access", label: "Format", value: "PDF download" },
      { group: "Access", label: "Delivery", value: "Instant after checkout" }
    ]
  },
  variants: {
    title: "Custom retail product with variants",
    category: "General retail",
    price: "Rs 4,900",
    compareAtPrice: "Rs 5,800",
    description: "A variant-heavy sample with size and color controls.",
    sku: "GEN-VAR-301",
    stockLabel: "11 in stock",
    discountLabel: "16% off",
    sizes: ["One", "Two", "Three"],
    colors: ["Blue", "Green", "White"],
    tags: ["configurable", "retail"],
    selectedOptions: ["Two", "Green"],
    attributes: [
      { group: "Product", label: "Package", value: "Standard retail box" },
      { group: "Product", label: "Warranty", value: "7-day replacement support" },
      { group: "Shipping", label: "Weight", value: "0.8 kg" }
    ]
  }
};

const normalizeProductInfoBlocks = (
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

const toForm = (settings: StoreSettings | null): ProductPageForm => ({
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

const serialize = (form: ProductPageForm) => JSON.stringify({
  ...form,
  productPageInfoBlocks: normalizeProductInfoBlocks(form.productPageInfoBlocks, form),
  productPageTrustBlocks: normalizeTrustBlocks(form.productPageTrustBlocks, form)
});

export function ProductDetailBuilderClient() {
  const [form, setForm] = useState<ProductPageForm>(defaultForm);
  const [savedSnapshot, setSavedSnapshot] = useState(serialize(defaultForm));
  const [activeSection, setActiveSection] = useState("style");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [sampleProfile, setSampleProfile] = useState<SampleProfile>("fashion");
  const [mobileMode, setMobileMode] = useState<"edit" | "preview">("edit");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const dirty = serialize(form) !== savedSnapshot;
  const saveState = isSaving ? "Saving" : error ? "Save failed" : dirty ? "Unsaved changes" : "Saved";

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await apiFetch<SettingsResponse>("/api/settings");
        const nextForm = toForm(response.data?.settings ?? null);
        setForm(nextForm);
        setSavedSnapshot(serialize(nextForm));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load product page settings");
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const updateForm = <TKey extends keyof ProductPageForm>(field: TKey, value: ProductPageForm[TKey]) => {
    setMessage("");
    setError("");
    setForm((current) => ({ ...current, [field]: value }));
  };

  const mergeForm = (fields: Partial<ProductPageForm>) => {
    setMessage("");
    setError("");
    setForm((current) => ({ ...current, ...fields }));
  };

  const updateInfoSection = (id: ProductPageInfoSectionId, patch: Partial<ProductPageInfoSection>) => {
    setMessage("");
    setError("");
    setForm((current) => ({
      ...current,
      productPageInfoSections: normalizeInfoSections(current.productPageInfoSections).map((section) =>
        section.id === id ? { ...section, ...patch } : section
      )
    }));
  };

  const moveInfoSection = (id: ProductPageInfoSectionId, direction: -1 | 1) => {
    setMessage("");
    setError("");
    setForm((current) => {
      const sections = normalizeInfoSections(current.productPageInfoSections);
      const index = sections.findIndex((section) => section.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= sections.length) return current;
      const next = [...sections];
      const currentSection = next[index];
      const targetSection = next[nextIndex];
      if (!currentSection || !targetSection) return current;
      next[index] = targetSection;
      next[nextIndex] = currentSection;
      return { ...current, productPageInfoSections: next.map((section, order) => ({ ...section, order })) };
    });
  };

  const updateTrustBlock = (id: ProductPageTrustBlockId, patch: Partial<ProductPageTrustBlock>) => {
    setMessage("");
    setError("");
    setForm((current) => ({
      ...current,
      productPageTrustBlocks: normalizeTrustBlocks(current.productPageTrustBlocks, current).map((block) =>
        block.id === id ? { ...block, ...patch } : block
      )
    }));
  };

  const moveTrustBlock = (id: ProductPageTrustBlockId, direction: -1 | 1) => {
    setMessage("");
    setError("");
    setForm((current) => {
      const blocks = normalizeTrustBlocks(current.productPageTrustBlocks, current);
      const index = blocks.findIndex((block) => block.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= blocks.length) return current;
      const next = [...blocks];
      const currentBlock = next[index];
      const targetBlock = next[nextIndex];
      if (!currentBlock || !targetBlock) return current;
      next[index] = targetBlock;
      next[nextIndex] = currentBlock;
      return { ...current, productPageTrustBlocks: next.map((block, order) => ({ ...block, order })) };
    });
  };

  const updateInfoBlocks = (updater: (blocks: ProductInfoBlock[]) => ProductInfoBlock[]) => {
    setMessage("");
    setError("");
    setForm((current) => ({
      ...current,
      productPageInfoBlocks: normalizeProductInfoBlocks(updater(normalizeProductInfoBlocks(current.productPageInfoBlocks, current)), current)
    }));
  };

  const toggleInfoBlock = (id: ProductInfoBlockId) => {
    const definition = productInfoBlockDefinitionMap.get(id);
    if (definition?.required) return;
    updateInfoBlocks((blocks) => blocks.map((block) => block.id === id ? { ...block, enabled: !block.enabled } : block));
  };

  const moveInfoBlock = (id: ProductInfoBlockId, direction: "up" | "down") => {
    updateInfoBlocks((blocks) => {
      const nextBlocks = [...blocks];
      const currentIndex = nextBlocks.findIndex((block) => block.id === id);
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= nextBlocks.length) return nextBlocks;
      const currentBlock = nextBlocks[currentIndex];
      const targetBlock = nextBlocks[targetIndex];
      if (!currentBlock || !targetBlock) return nextBlocks;
      nextBlocks[currentIndex] = targetBlock;
      nextBlocks[targetIndex] = currentBlock;
      return nextBlocks.map((block, index) => ({ ...block, order: index }));
    });
  };

  const updateInfoBlockLabel = (id: ProductInfoBlockId, customLabel: string) => {
    updateInfoBlocks((blocks) => blocks.map((block) => block.id === id ? { ...block, customLabel } : block));
  };

  const save = async () => {
    if (isSaving || !dirty) return;
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<SettingsResponse>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ ...form, productPageInfoBlocks: normalizeProductInfoBlocks(form.productPageInfoBlocks, form) })
      });
      const nextForm = toForm(response.data?.settings ?? null);
      setForm(nextForm);
      setSavedSnapshot(serialize(nextForm));
      setMessage("Product page settings saved. Storefront product pages now use this configuration.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product page settings");
    } finally {
      setIsSaving(false);
    }
  };

  const reset = () => {
    mergeForm(defaultForm);
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
  };

  const activeStepIndex = Math.max(0, sectionLinks.findIndex((item) => item.id === activeSection));
  const activeStep = sectionLinks[activeStepIndex] ?? sectionLinks[0]!;
  const previousStep = sectionLinks[Math.max(0, activeStepIndex - 1)] ?? activeStep;
  const nextStep = sectionLinks[Math.min(sectionLinks.length - 1, activeStepIndex + 1)] ?? activeStep;

  return (
    <AuthGuard>
      <AdminLayout>
        <main className="min-w-0 overflow-x-hidden rounded-3xl bg-zinc-950">
          <BuilderHeader
            dirty={dirty}
            isLoading={isLoading}
            isSaving={isSaving}
            saveState={saveState}
            previewUrl={storefrontPreviewUrl}
            onReset={reset}
            onSave={() => void save()}
          />

          <div className="border-b border-zinc-800 bg-zinc-950 px-3 py-3 lg:hidden">
            <div className="grid grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
              {(["edit", "preview"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMobileMode(mode)}
                  className={`min-h-11 rounded-xl px-3 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${mobileMode === mode ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-950/20" : "text-zinc-400 hover:bg-zinc-800 hover:text-white"}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {message ? <StatusBanner tone="success">{message}</StatusBanner> : null}
          {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}

          <div className="mx-auto grid w-full max-w-[1800px] min-w-0 gap-5 px-3 py-5 sm:gap-6 sm:px-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-5 min-[1400px]:grid-cols-[220px_minmax(0,1fr)_400px] 2xl:grid-cols-[230px_minmax(0,1fr)_440px]">
            <BuilderNavigation activeSection={activeSection} onSelect={scrollToSection} hiddenOnMobile={mobileMode !== "edit"} />

            <section className={`min-w-0 space-y-4 lg:space-y-5 ${mobileMode === "preview" ? "hidden lg:block" : ""}`}>
              {isLoading ? <LoadingSkeleton /> : (
                <>
                  <div className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 shadow-xl shadow-black/20 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Step {activeStepIndex + 1} of {sectionLinks.length}</p>
                        <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">{activeStep.label}</h2>
                        <p className="mt-1 text-sm leading-6 text-zinc-400">Make one clear change at a time. The live preview stays beside you on desktop and moves into Preview mode on mobile.</p>
                      </div>
                      <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
                        <button type="button" onClick={() => setActiveSection(previousStep.id)} disabled={activeStepIndex === 0} className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-xs font-black uppercase tracking-[0.12em] text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                        <button type="button" onClick={() => setActiveSection(nextStep.id)} disabled={activeStepIndex === sectionLinks.length - 1} className="min-h-11 rounded-2xl bg-emerald-500 px-4 text-xs font-black uppercase tracking-[0.12em] text-zinc-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-600 disabled:shadow-none">Next</button>
                      </div>
                    </div>
                  </div>

                  <BuilderSection id="style" active={activeSection === "style"} title="Page Style" description="Set the global product-page presentation. These controls affect every storefront product page.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      {styleOptions.map((option) => (
                        <VisualOptionCard
                          key={option.id}
                          selected={form.productPageTemplate === option.id}
                          title={option.title}
                          description={option.description}
                          icon={<LayoutDashboard className="h-5 w-5" />}
                          onClick={() => updateForm("productPageTemplate", option.id)}
                        />
                      ))}
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                      <SelectField label="Breadcrumb style" value={form.productPageBreadcrumbStyle} onChange={(value) => updateForm("productPageBreadcrumbStyle", value as BreadcrumbStyle)} options={[["minimal", "Minimal clean"], ["boutique", "Boutique panel"], ["editorial", "Editorial panel"]]} />
                      <SelectField label="Information panel style" value={form.productPageInfoStyle} onChange={(value) => updateForm("productPageInfoStyle", value as InfoStyle)} options={[["clean", "Clean"], ["card", "Soft card"], ["editorial", "Editorial divider"]]} />
                      <TextField label="Product label" value={form.productPageProductLabel} onChange={(value) => updateForm("productPageProductLabel", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="gallery" active={activeSection === "gallery"} title="Product Gallery" description="Choose how product media appears. Current storefront supports clean image, left thumbnails, or bottom thumbnails.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <VisualOptionCard selected={form.productPageMediaLayout === "thumbs_left"} title="Vertical thumbnails" description="Best desktop shopping layout with thumbnails beside the image." icon={<GalleryVertical className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "thumbs_left", productPageShowThumbnails: true })} />
                      <VisualOptionCard selected={form.productPageMediaLayout === "thumbs_bottom"} title="Bottom thumbnails" description="Flexible strip below the image for responsive catalogs." icon={<PanelRight className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "thumbs_bottom", productPageShowThumbnails: true })} />
                      <VisualOptionCard selected={form.productPageMediaLayout === "clean"} title="Clean image" description="Minimal image-first gallery without visible thumbnails." icon={<Box className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "clean", productPageShowThumbnails: false })} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <SelectField label="Image aspect ratio" value={form.productPageImageAspectRatio} onChange={(value) => updateForm("productPageImageAspectRatio", value as ImageAspectRatio)} options={[["portrait", "Portrait 4:5"], ["square", "Square 1:1"], ["landscape", "Landscape 4:3"], ["natural", "Natural / original"]]} />
                      <SelectField label="Image fit" value={form.productPageImageFit} onChange={(value) => updateForm("productPageImageFit", value as ImageFit)} options={[["cover", "Cover frame"], ["contain", "Contain full image"]]} />
                      <SelectField label="Zoom behavior" value={form.productPageZoomMode} onChange={(value) => updateForm("productPageZoomMode", value as ZoomMode)} options={[["hover", "Hover zoom + lightbox"], ["click", "Click lightbox only"], ["disabled", "Disabled"]]} />
                      <SelectField label="Badge position" value={form.productPageBadgePosition} onChange={(value) => updateForm("productPageBadgePosition", value as BadgePosition)} options={[["top_left", "Top left"], ["top_right", "Top right"], ["bottom_left", "Bottom left"], ["bottom_right", "Bottom right"]]} />
                      <SelectField label="Mobile gallery" value={form.productPageMobileGalleryMode} onChange={(value) => updateForm("productPageMobileGalleryMode", value as MobileGalleryMode)} options={[["thumbnails", "Show thumbnail strip"], ["swipe_only", "Image only / swipe focused"]]} />
                      <ToggleTile title="Show thumbnails" checked={form.productPageShowThumbnails} onChange={(value) => updateForm("productPageShowThumbnails", value)} />
                    </div>
                    <SupportNote>Use cover for premium cropped product photography. Use contain when clients upload catalog, electronics, furniture, or packaging images that must not be cropped.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="information" active={activeSection === "information"} title="Product Information" description="Choose exactly which product facts appear beside the gallery, then arrange them in the order customers should read them.">
                    <ProductInfoBlockEditor
                      blocks={form.productPageInfoBlocks}
                      onToggle={toggleInfoBlock}
                      onMove={moveInfoBlock}
                      onLabelChange={updateInfoBlockLabel}
                    />
                    <SupportNote>Blocks only render on the storefront when the product has matching data. Required blocks keep the buying page understandable and cannot be hidden.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="purchase" active={activeSection === "purchase"} title="Purchase Experience" description="Tune the buying controls and conversion area.">
                    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <TextField label="Primary add-to-cart label" value={form.productPagePrimaryCtaLabel} onChange={(value) => updateForm("productPagePrimaryCtaLabel", value)} />
                      <TextField label="Buy now label" value={form.productPageBuyNowLabel} onChange={(value) => updateForm("productPageBuyNowLabel", value)} />
                      <TextField label="Sold-out label" value={form.productPageSoldOutLabel} onChange={(value) => updateForm("productPageSoldOutLabel", value)} />
                      <TextField label="Wishlist label" value={form.productPageWishlistLabel} onChange={(value) => updateForm("productPageWishlistLabel", value)} />
                      <TextField label="Low-stock threshold" type="number" value={String(form.productPageLowStockThreshold)} onChange={(value) => updateForm("productPageLowStockThreshold", Math.max(0, Number(value) || 0))} />
                      <SelectField label="Cart feedback" value={form.productPageCartFeedbackStyle} onChange={(value) => updateForm("productPageCartFeedbackStyle", value as CartFeedbackStyle)} options={[["inline", "Inline message"], ["toast", "Toast-style message"], ["redirect", "Redirect to cart after add"]]} />
                      <SelectField label="Button layout" value={form.productPagePurchaseButtonLayout} onChange={(value) => updateForm("productPagePurchaseButtonLayout", value as PurchaseButtonLayout)} options={[["stacked", "Stacked buttons"], ["inline", "Inline buttons"]]} />
                      <SelectField label="Button size" value={form.productPagePurchaseButtonSize} onChange={(value) => updateForm("productPagePurchaseButtonSize", value as PurchaseButtonSize)} options={[["compact", "Compact"], ["standard", "Standard"], ["large", "Large"]]} />
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Show quantity selector" checked={form.productPageShowQuantitySelector} onChange={(value) => updateForm("productPageShowQuantitySelector", value)} />
                      <ToggleTile title="Show Buy Now button" checked={form.productPageShowBuyNow} onChange={(value) => updateForm("productPageShowBuyNow", value)} />
                      <ToggleTile title="Show wishlist action" checked={form.productPageShowWishlistButton} onChange={(value) => updateForm("productPageShowWishlistButton", value)} />
                      <ToggleTile title="Show low-stock message" checked={form.productPageShowLowStockMessage} onChange={(value) => updateForm("productPageShowLowStockMessage", value)} />
                      <ToggleTile title="Trust notes" checked={form.productPageShowTrustNotes} onChange={(value) => updateForm("productPageShowTrustNotes", value)} />
                      <ToggleTile title="Product support link" checked={form.productPageShowAskQuestion} onChange={(value) => updateForm("productPageShowAskQuestion", value)} />
                      <ToggleTile title="Mobile sticky buy bar" checked={form.productPageStickyBuyEnabled} onChange={(value) => updateForm("productPageStickyBuyEnabled", value)} />
                    </div>
                    <SupportNote>Buy Now adds the selected product to the cart first, then sends the customer to checkout. If the customer is not signed in, the normal account message is shown.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="options" active={activeSection === "options"} title="Product Options" description="Select a product behavior preset. The storefront renders size, color, and option controls only when the product actually has that data.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      {productTypes.map((option) => (
                        <VisualOptionCard
                          key={option.id}
                          selected={form.productPageDefaultProductType === option.id}
                          title={option.title}
                          description={option.description}
                          icon={<WandSparkles className="h-5 w-5" />}
                          onClick={() => mergeForm(option.fields)}
                        />
                      ))}
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <TextField label="Size guide label" value={form.productPageSizeGuideLabel} onChange={(value) => updateForm("productPageSizeGuideLabel", value)} />
                      <TextField label="Size guide URL" value={form.productPageSizeGuideUrl} onChange={(value) => updateForm("productPageSizeGuideUrl", value)} placeholder="/pages/size-guide or https://..." />
                    </div>
                    <div className="mt-4">
                      <ToggleTile title="Show size guide when sizes exist" checked={form.productPageShowSizeGuide} onChange={(value) => updateForm("productPageShowSizeGuide", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="attributes" active={activeSection === "attributes"} title="Attributes & Variants" description="Control how selected options and product specifications appear on the storefront product page.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Show specifications" checked={form.productPageShowAttributes} onChange={(value) => updateForm("productPageShowAttributes", value)} />
                      <ToggleTile title="Show group headings" checked={form.productPageShowAttributeGroups} onChange={(value) => updateForm("productPageShowAttributeGroups", value)} />
                      <ToggleTile title="Show selected options summary" checked={form.productPageShowVariantSummary} onChange={(value) => updateForm("productPageShowVariantSummary", value)} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <TextField label="Specifications title" value={form.productPageAttributesTitle} onChange={(value) => updateForm("productPageAttributesTitle", value)} />
                      <SelectField label="Specifications style" value={form.productPageAttributesDisplayMode} onChange={(value) => updateForm("productPageAttributesDisplayMode", value as AttributeDisplayMode)} options={[["table", "Clean table"], ["stacked", "Stacked cards"], ["accordion", "Accordion section"]]} />
                      <SelectField label="Mobile specifications style" value={form.productPageMobileAttributesMode} onChange={(value) => updateForm("productPageMobileAttributesMode", value as MobileAttributesMode)} options={[["accordion", "Collapsed accordion"], ["stacked", "Stacked on page"]]} />
                      <TextField label="Selected options label" value={form.productPageVariantSummaryLabel} onChange={(value) => updateForm("productPageVariantSummaryLabel", value)} />
                    </div>
                    <SupportNote>Specifications only show when the product has visible attributes. The selected options summary updates from the customer's chosen size, color, material, or any other variant option.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="trust" active={activeSection === "trust"} title="Trust and Delivery" description="Write neutral support copy that works for physical or digital product types.">
                    <div className="grid gap-3 md:grid-cols-2">
                      <ToggleTile title="Show trust blocks" checked={form.productPageShowTrustNotes} onChange={(value) => updateForm("productPageShowTrustNotes", value)} />
                      <SelectField
                        label="Trust block layout"
                        value={form.productPageTrustBlockLayout}
                        onChange={(value) => updateForm("productPageTrustBlockLayout", value as ProductPageTrustBlockLayout)}
                        options={[["compact", "Compact row"], ["cards", "Soft cards"], ["inline", "Inline notes"]]}
                      />
                    </div>
                    <TrustBlocksEditor form={form} onUpdate={updateTrustBlock} onMove={moveTrustBlock} />
                    <details className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900">
                      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black text-zinc-200">
                        Legacy shipping and support copy
                        <ChevronDown className="h-4 w-4" />
                      </summary>
                      <div className="grid gap-4 border-t border-zinc-800 px-4 py-4 md:grid-cols-2">
                        <TextField label="Shipping heading" value={form.productPageShippingInfoTitle} onChange={(value) => updateForm("productPageShippingInfoTitle", value)} />
                        <TextField label="Care/support heading" value={form.productPageCareInfoTitle} onChange={(value) => updateForm("productPageCareInfoTitle", value)} />
                        <TextareaField label="Shipping text" value={form.productPageShippingInfoText} onChange={(value) => updateForm("productPageShippingInfoText", value)} />
                        <TextareaField label="Care/support text" value={form.productPageCareInfoText} onChange={(value) => updateForm("productPageCareInfoText", value)} />
                      </div>
                    </details>
                    <SupportNote>Use the block list for the storefront product trust row. Legacy fields remain for older information-section content and saved data compatibility.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="sections" active={activeSection === "sections"} title="Information Sections" description="Control long-form product content below the buying area. Enable, rename, reorder, and choose how each section appears.">
                    <InfoSectionsEditor form={form} onUpdate={updateInfoSection} onMove={moveInfoSection} />
                  </BuilderSection>

                  <BuilderSection id="related" active={activeSection === "related"} title="Related Products" description="Control whether related products appear below the product detail page.">
                    <div className="grid gap-3 md:grid-cols-2">
                      <ToggleTile title="Show recommendations" checked={form.productPageShowRelatedProducts} onChange={(value) => updateForm("productPageShowRelatedProducts", value)} />
                      <SelectField label="Product source" value={form.productPageRelatedSource} onChange={(value) => updateForm("productPageRelatedSource", value as RelatedSource)} options={[["same_category", "Same category"], ["featured", "Featured products"], ["latest", "Latest products"]]} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <TextField label="Eyebrow text" value={form.productPageRelatedEyebrow} onChange={(value) => updateForm("productPageRelatedEyebrow", value)} />
                      <TextField label="Section heading" value={form.productPageRelatedTitle} onChange={(value) => updateForm("productPageRelatedTitle", value)} />
                      <TextareaField label="Short description" value={form.productPageRelatedDescription} onChange={(value) => updateForm("productPageRelatedDescription", value)} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label="Products to show" type="number" value={String(form.productPageRelatedLimit)} onChange={(value) => updateForm("productPageRelatedLimit", Math.min(12, Math.max(1, Number(value) || 1)))} />
                        <SelectField label="Display style" value={form.productPageRelatedLayout} onChange={(value) => updateForm("productPageRelatedLayout", value as RelatedLayout)} options={[["grid", "Clean grid"], ["carousel", "Horizontal carousel"]]} />
                      </div>
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <SelectField label="Desktop columns" value={String(form.productPageRelatedDesktopColumns)} onChange={(value) => updateForm("productPageRelatedDesktopColumns", Number(value))} options={[["2", "2 columns"], ["3", "3 columns"], ["4", "4 columns"], ["5", "5 columns"]]} />
                      <SelectField label="Mobile columns" value={String(form.productPageRelatedMobileColumns)} onChange={(value) => updateForm("productPageRelatedMobileColumns", Number(value))} options={[["1", "1 column"], ["2", "2 columns"]]} />
                      <ToggleTile title="Show view-all link" checked={form.productPageRelatedShowViewAll} onChange={(value) => updateForm("productPageRelatedShowViewAll", value)} />
                      <ToggleTile title="Show price" checked={form.productPageRelatedShowPrice} onChange={(value) => updateForm("productPageRelatedShowPrice", value)} />
                      <ToggleTile title="Show wishlist heart" checked={form.productPageRelatedShowWishlist} onChange={(value) => updateForm("productPageRelatedShowWishlist", value)} />
                    </div>
                    <SupportNote>Same category is best for fashion outfits and accessories. Featured/latest are useful when a product has too few category matches.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="mobile" active={activeSection === "mobile"} title="Mobile Experience" description="Keep the buying experience fast and touch-friendly on phones and tablets.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Sticky add-to-cart" checked={form.productPageStickyBuyEnabled} onChange={(value) => updateForm("productPageStickyBuyEnabled", value)} />
                      <ToggleTile title="Compact gallery" checked={form.productPageMediaLayout !== "thumbs_left"} onChange={(value) => updateForm("productPageMediaLayout", value ? "thumbs_bottom" : "thumbs_left")} />
                      <ToggleTile title="Support link" checked={form.productPageShowAskQuestion} onChange={(value) => updateForm("productPageShowAskQuestion", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="advanced" active={activeSection === "advanced"} title="Advanced Settings" description="Useful technical controls only. Keep this area small so non-technical clients are not overwhelmed.">
                    <div className="mb-4 max-w-md">
                      <TextField label="Back link label" value={form.productPageBackLinkLabel} onChange={(value) => updateForm("productPageBackLinkLabel", value)} />
                    </div>
                    <details className="rounded-2xl border border-zinc-800 bg-zinc-900">
                      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black text-zinc-200">
                        Storefront integration notes
                        <ChevronDown className="h-4 w-4" />
                      </summary>
                      <div className="border-t border-zinc-800 px-4 py-4 text-sm leading-6 text-zinc-400">
                        Saved settings are stored on the Settings API and consumed by the storefront product detail route. The builder does not create fake product attributes; deeper per-category fields should be built as a Product Attributes module.
                      </div>
                    </details>
                  </BuilderSection>
                </>
              )}
            </section>

            <ProductDetailPreview
              form={form}
              device={previewDevice}
              sampleProfile={sampleProfile}
              onDeviceChange={setPreviewDevice}
              onSampleChange={setSampleProfile}
              previewUrl={storefrontPreviewUrl}
              hiddenOnMobile={mobileMode !== "preview"}
            />
          </div>
        </main>
      </AdminLayout>
    </AuthGuard>
  );
}

function BuilderHeader({
  dirty,
  isLoading,
  isSaving,
  saveState,
  previewUrl,
  onReset,
  onSave
}: {
  dirty: boolean;
  isLoading: boolean;
  isSaving: boolean;
  saveState: string;
  previewUrl: string;
  onReset: () => void;
  onSave: () => void;
}) {
  return (
    <header className="sticky top-[76px] z-20 border-b border-zinc-800 bg-zinc-950/90 px-3 py-4 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-4 lg:px-5">
      <div className="mx-auto flex max-w-[1800px] min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <p className="font-admin-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Website Builder</p>
          <h1 className="font-admin-heading mt-1 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">Product Detail Page Builder</h1>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-zinc-400">
            Configure the global fashion product page for clothing, shoes, accessories, boutique pieces, kids wear, and mixed fashion catalogs.
          </p>
        </div>
        <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center xl:w-auto xl:justify-end">
          <SaveStatus state={saveState} />
          <Link href={previewUrl} target="_blank" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-center text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:px-4">
            Preview storefront
          </Link>
          <button type="button" onClick={onReset} disabled={isLoading || isSaving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4">
            <RotateCcw className="h-4 w-4" />
            Restore defaults
          </button>
          <button type="button" onClick={onSave} disabled={isLoading || isSaving || !dirty} className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-600 disabled:shadow-none sm:col-span-1 sm:px-5">
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </header>
  );
}

function SaveStatus({ state }: { state: string }) {
  const style = state === "Saved" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : state === "Save failed" ? "border-red-500/30 bg-red-500/10 text-red-400" : state === "Saving" ? "border-sky-500/30 bg-sky-500/10 text-sky-400" : "border-amber-500/30 bg-amber-500/10 text-amber-300";
  return <span className={`col-span-2 inline-flex min-h-10 shrink-0 items-center justify-center rounded-2xl border px-3 text-xs font-semibold uppercase tracking-[0.12em] sm:col-span-1 ${style}`}>{state}</span>;
}

function BuilderNavigation({ activeSection, onSelect, hiddenOnMobile }: { activeSection: string; onSelect: (id: string) => void; hiddenOnMobile: boolean }) {
  return (
    <aside className={`${hiddenOnMobile ? "hidden lg:block" : ""} min-w-0 lg:sticky lg:top-[172px] lg:self-start`}>
      <nav className="flex max-w-full gap-2 overflow-x-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-2 shadow-xl shadow-black/20 [scrollbar-width:none] lg:block lg:overflow-visible" aria-label="Product page builder sections">
        {sectionLinks.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button key={item.id} type="button" aria-current={isActive ? "step" : undefined} onClick={() => onSelect(item.id)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 lg:mb-1 lg:w-full lg:shrink lg:last:mb-0 ${isActive ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-950/20" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"}`}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap lg:min-w-0 lg:truncate lg:whitespace-normal">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function BuilderSection({ id, active, title, description, children }: { id: string; active: boolean; title: string; description: string; children: ReactNode }) {
  if (!active) return null;

  return (
    <section id={`builder-${id}`} className="scroll-mt-40 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl shadow-black/20">
      <div className="border-b border-zinc-800 bg-gradient-to-r from-zinc-900 to-zinc-950 px-4 py-4 sm:px-5">
        <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-zinc-500">{description}</p>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function VisualOptionCard({ selected, title, description, icon, onClick }: { selected: boolean; title: string; description: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`min-h-32 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${selected ? "border-emerald-500 bg-emerald-500/10 text-white shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:-translate-y-0.5 hover:border-zinc-600 hover:bg-zinc-800"}`}>
      <span className={`grid h-10 w-10 place-items-center rounded-xl border ${selected ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-400"}`}>{icon}</span>
      <span className="mt-3 block text-sm font-semibold">{title}</span>
      <span className={`mt-2 block text-xs leading-5 ${selected ? "text-emerald-100/70" : "text-zinc-500"}`}>{description}</span>
    </button>
  );
}

function ToggleTile({ title, checked, onChange }: { title: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)} className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${checked ? "border-emerald-500/40 bg-emerald-500/10 text-white shadow-sm shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className={`mt-1 block text-xs font-medium ${checked ? "text-emerald-300" : "text-zinc-500"}`}>{checked ? "Visible" : "Hidden"}</span>
      </span>
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function ProductInfoBlockEditor({
  blocks,
  onToggle,
  onMove,
  onLabelChange
}: {
  blocks: ProductInfoBlock[];
  onToggle: (id: ProductInfoBlockId) => void;
  onMove: (id: ProductInfoBlockId, direction: "up" | "down") => void;
  onLabelChange: (id: ProductInfoBlockId, value: string) => void;
}) {
  const orderedBlocks = normalizeProductInfoBlocks(blocks);

  return (
    <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
      <div className="grid grid-cols-[minmax(0,1fr)_112px_96px] gap-3 border-b border-zinc-800 bg-zinc-900 px-4 py-3 text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500 max-md:hidden">
        <span>Block</span>
        <span>Visibility</span>
        <span>Order</span>
      </div>
      <div className="divide-y divide-zinc-800">
        {orderedBlocks.map((block, index) => {
          const definition = productInfoBlockDefinitionMap.get(block.id);
          if (!definition) return null;
          const Icon = definition.icon;
          const labelValue = block.customLabel ?? definition.defaultLabel;

          return (
            <div key={block.id} className={`grid gap-3 bg-zinc-950 px-4 py-4 md:grid-cols-[minmax(0,1fr)_112px_96px] md:items-start ${block.enabled ? "" : "opacity-70"}`}>
              <div className="min-w-0">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${block.enabled ? "bg-emerald-500 text-zinc-950" : "bg-zinc-900 text-zinc-500"}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-white">{index + 1}. {definition.title}</p>
                      {definition.required ? <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-zinc-500">Required</span> : null}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">{definition.description}</p>
                    {definition.editableLabel ? (
                      <label className="mt-3 block max-w-sm">
                        <span className="text-[10px] font-black uppercase tracking-[0.14em] text-zinc-500">Storefront label</span>
                        <input
                          value={labelValue}
                          onChange={(event) => onLabelChange(block.id, event.target.value)}
                          placeholder={definition.defaultLabel}
                          className="mt-1 min-h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={definition.required}
                onClick={() => onToggle(block.id)}
                className={`min-h-11 rounded-2xl border px-3 text-xs font-black uppercase tracking-[0.1em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-60 ${block.enabled ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-zinc-800 bg-zinc-900 text-zinc-500"}`}
              >
                {block.enabled ? "Visible" : "Hidden"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-label={`Move ${definition.title} up`}
                  disabled={index === 0}
                  onClick={() => onMove(block.id, "up")}
                  className="min-h-11 rounded-2xl border border-zinc-700 text-sm font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Up
                </button>
                <button
                  type="button"
                  aria-label={`Move ${definition.title} down`}
                  disabled={index === orderedBlocks.length - 1}
                  onClick={() => onMove(block.id, "down")}
                  className="min-h-11 rounded-2xl border border-zinc-700 text-sm font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Down
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrustBlocksEditor({
  form,
  onUpdate,
  onMove
}: {
  form: ProductPageForm;
  onUpdate: (id: ProductPageTrustBlockId, patch: Partial<ProductPageTrustBlock>) => void;
  onMove: (id: ProductPageTrustBlockId, direction: -1 | 1) => void;
}) {
  const blocks = normalizeTrustBlocks(form.productPageTrustBlocks, form);

  return (
    <div className="mt-5 space-y-3">
      {blocks.map((block, index) => (
        <div key={block.id} className={`rounded-3xl border border-zinc-800 bg-zinc-900/50 p-4 shadow-sm transition sm:p-5 ${block.enabled ? "" : "opacity-75"}`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                  {index + 1}
                </span>
                <p className="text-sm font-black text-white">{block.title || "Trust block"}</p>
                {!block.enabled ? <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-zinc-500">Hidden</span> : null}
              </div>
              <p className="mt-1 text-xs leading-5 text-zinc-500">Shown near Add to Cart to answer delivery, payment, support, and confidence questions.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onMove(block.id, -1)} disabled={index === 0} className="min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-40">Up</button>
              <button type="button" onClick={() => onMove(block.id, 1)} disabled={index === blocks.length - 1} className="min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-40">Down</button>
              <button
                type="button"
                onClick={() => onUpdate(block.id, { enabled: !block.enabled })}
                className={`min-h-10 rounded-xl px-3 py-2 text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${block.enabled ? "bg-emerald-500 text-zinc-950" : "border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:bg-zinc-900"}`}
              >
                {block.enabled ? "Visible" : "Hidden"}
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <TextField label="Block title" value={block.title} onChange={(value) => onUpdate(block.id, { title: value })} />
            <TextField label="Short support text" value={block.text} placeholder={automaticTexts[block.id]} onChange={(value) => onUpdate(block.id, { text: value })} />
            <SelectField
              label="Icon style"
              value={block.icon}
              onChange={(value) => onUpdate(block.id, { icon: value as ProductPageTrustBlockIcon })}
              options={[["truck", "Delivery"], ["refresh", "Returns"], ["shield", "Secure"], ["support", "Support"], ["badge", "Quality"], ["payment", "Payment"]]}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function TextField({ label, value, onChange, placeholder = "", type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: "text" | "number" }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function TextareaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={5} className="mt-2 min-h-32 w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<[string, string]>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  );
}

function InfoSectionsEditor({
  form,
  onUpdate,
  onMove
}: {
  form: ProductPageForm;
  onUpdate: (id: ProductPageInfoSectionId, patch: Partial<ProductPageInfoSection>) => void;
  onMove: (id: ProductPageInfoSectionId, direction: -1 | 1) => void;
}) {
  const sections = normalizeInfoSections(form.productPageInfoSections);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-4">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-zinc-500">Visible sections</p>
          <p className="mt-2 text-2xl font-black text-white">{sections.filter((section) => section.enabled).length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-4 md:col-span-2">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-zinc-500">Storefront behavior</p>
          <p className="mt-2 text-sm leading-6 text-zinc-400">Sections render in this order below the purchase area. Hidden sections are skipped automatically.</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        {sections.map((section, index) => {
          const definition = infoSectionDefinitions.find((item) => item.id === section.id);
          return (
            <div key={section.id} className="grid gap-4 border-b border-zinc-800 p-4 last:border-b-0 sm:p-5 xl:grid-cols-[minmax(0,1fr)_170px_120px_160px] xl:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-xs font-black text-zinc-500">{index + 1}</span>
                  <p className="text-sm font-black text-white">{definition?.label ?? section.label}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-black ${section.enabled ? "bg-emerald-500/10 text-emerald-300" : "bg-zinc-900 text-zinc-500"}`}>{section.enabled ? "Visible" : "Hidden"}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{definition?.description}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <TextField label="Storefront label" value={section.label} onChange={(value) => onUpdate(section.id, { label: value })} />
                  <TextareaField label="Your own text (optional)" value={section.content ?? ""} onChange={(value) => onUpdate(section.id, { content: value })} />
                </div>
              </div>
              <SelectField label="Display" value={section.displayMode} onChange={(value) => onUpdate(section.id, { displayMode: value as InfoSectionDisplayMode })} options={[["accordion", "Accordion"], ["tabs", "Tabs"], ["stacked", "Stacked"], ["cards", "Cards"], ["spec_table", "Spec table"]]} />
              <ToggleTile title="Visible" checked={section.enabled} onChange={(value) => onUpdate(section.id, { enabled: value })} />
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onMove(section.id, -1)} disabled={index === 0} className="min-h-11 rounded-2xl border border-zinc-700 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40">Move up</button>
                <button type="button" onClick={() => onMove(section.id, 1)} disabled={index === sections.length - 1} className="min-h-11 rounded-2xl border border-zinc-700 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40">Move down</button>
                <label className="col-span-2 flex min-h-11 items-center gap-2 rounded-2xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-400">
                  <input type="checkbox" checked={section.defaultOpen} onChange={(event) => onUpdate(section.id, { defaultOpen: event.target.checked })} />
                  Open by default
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <SupportNote>Descriptions use product catalog copy. Specifications and dynamic attributes appear only when the product has visible attributes. FAQs and reviews are ready controls for the next storefront data connection pass.</SupportNote>
    </div>
  );
}

function ProductDetailPreview({
  form,
  device,
  sampleProfile,
  previewUrl,
  onDeviceChange,
  onSampleChange,
  hiddenOnMobile
}: {
  form: ProductPageForm;
  device: PreviewDevice;
  sampleProfile: SampleProfile;
  previewUrl: string;
  onDeviceChange: (device: PreviewDevice) => void;
  onSampleChange: (profile: SampleProfile) => void;
  hiddenOnMobile: boolean;
}) {
  const sample = samples[sampleProfile];
  const hasSizes = sample.sizes.length > 0;
  const hasColors = sample.colors.length > 0;
  const previewWidth = device === "mobile" ? "max-w-[320px]" : device === "tablet" ? "max-w-[480px]" : "max-w-full";
  const previewGrid = device === "desktop" ? "2xl:grid-cols-[minmax(0,1fr)_minmax(0,0.86fr)]" : "grid-cols-1";
  const showThumbs = form.productPageShowThumbnails && form.productPageMediaLayout !== "clean" && (device !== "mobile" || form.productPageMobileGalleryMode === "thumbnails");
  const imageAspectClass = form.productPageImageAspectRatio === "square" ? "aspect-square" : form.productPageImageAspectRatio === "landscape" ? "aspect-[4/3]" : form.productPageImageAspectRatio === "natural" ? "aspect-[3/4]" : "aspect-[4/5]";
  const imageFitClass = form.productPageImageFit === "contain" ? "bg-gradient-to-br from-slate-100 to-slate-200 p-6" : "bg-gradient-to-br from-slate-200 via-stone-100 to-slate-300";
  const badgePositionClass = form.productPageBadgePosition === "top_right" ? "right-3 top-3" : form.productPageBadgePosition === "bottom_left" ? "bottom-3 left-3" : form.productPageBadgePosition === "bottom_right" ? "bottom-3 right-3" : "left-3 top-3";
  const previewInfoBlocks = normalizeProductInfoBlocks(form.productPageInfoBlocks, form).filter((block) => block.enabled && (form.productPageShowWishlistButton || block.id !== "wishlist"));

  return (
    <aside className={`${hiddenOnMobile ? "hidden lg:block" : ""} min-w-0 lg:col-start-2 min-[1400px]:col-start-auto min-[1400px]:sticky min-[1400px]:top-[172px] min-[1400px]:self-start`}>
      <section className="min-w-0 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/30">
        <div className="border-b border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Responsive Canvas</p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Storefront Preview</h2>
            </div>
            <Link href={previewUrl} target="_blank" className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 hover:text-emerald-400">Open</Link>
          </div>
          <div className="mt-4 grid grid-cols-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-1">
            {(["desktop", "tablet", "mobile"] as const).map((item) => {
              const Icon = item === "desktop" ? Monitor : item === "tablet" ? Tablet : Smartphone;
              return (
                <button key={item} type="button" onClick={() => onDeviceChange(item)} className={`flex min-h-10 items-center justify-center gap-1 rounded-xl text-xs font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${device === item ? "bg-emerald-500 text-zinc-950 shadow-sm" : "text-zinc-400 hover:bg-zinc-800 hover:text-white"}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {item}
                </button>
              );
            })}
          </div>
          <div className="mt-4">
            <SelectField label="Sample product profile" value={sampleProfile} onChange={(value) => onSampleChange(value as SampleProfile)} options={[["fashion", "Fashion item"], ["electronics", "Electronic item"], ["home", "Home product"], ["simple", "Simple product"], ["variants", "Product with variants"]]} />
          </div>
        </div>

        <div className="min-w-0 bg-zinc-950 p-3 sm:p-5">
          <div className={`mx-auto min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-black/20 ${previewWidth}`}>
            <div className="border-b border-slate-200 px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
              Home / Products / {sample.title}
            </div>
            <div className={`grid min-w-0 gap-4 p-4 ${previewGrid}`}>
              <div className={showThumbs && device === "desktop" && form.productPageMediaLayout === "thumbs_left" ? "grid grid-cols-[48px_minmax(0,1fr)] gap-2" : ""}>
                {showThumbs && device === "desktop" && form.productPageMediaLayout === "thumbs_left" ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((item) => <div key={item} className="aspect-[4/5] rounded-sm bg-slate-200" />)}
                  </div>
                ) : null}
                <div className={`relative rounded-sm ${imageAspectClass} ${imageFitClass}`}>
                  <span className={`absolute ${badgePositionClass} rounded-full bg-slate-950 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-white`}>Sale</span>
                  {form.productPageImageFit === "contain" ? <div className="h-full w-full rounded bg-white/70 ring-1 ring-white" /> : null}
                  {form.productPageZoomMode !== "disabled" ? <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-slate-700">{form.productPageZoomMode === "hover" ? "Hover zoom" : "Lightbox"}</span> : null}
                </div>
                {showThumbs && form.productPageMediaLayout === "thumbs_bottom" ? (
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((item) => <div key={item} className="aspect-square rounded-sm bg-slate-200" />)}
                  </div>
                ) : null}
              </div>
              <div className={`min-w-0 ${form.productPageInfoStyle === "card" ? "rounded-2xl border border-slate-200 p-4" : ""}`}>
                <div className="space-y-3">
                  {previewInfoBlocks.map((block) => <PreviewInfoBlock key={block.id} block={block} sample={sample} />)}
                </div>
                <div className="mt-4 space-y-3">
                  {hasSizes ? <PreviewOptions label={form.productPageDefaultProductType === "shoes" ? "Shoe size" : "Size"} values={sample.sizes} helper={form.productPageShowSizeGuide ? form.productPageSizeGuideLabel : ""} /> : null}
                  {hasColors ? <PreviewOptions label="Color" values={sample.colors} /> : null}
                </div>
                {form.productPageShowVariantSummary && sample.selectedOptions.length ? (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{form.productPageVariantSummaryLabel || "Selected options"}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sample.selectedOptions.map((option) => <span key={option} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">{option}</span>)}
                    </div>
                  </div>
                ) : null}
                {form.productPageShowLowStockMessage ? <p className="mt-4 rounded-full bg-amber-50 px-3 py-2 text-center text-[10px] font-black uppercase tracking-[0.12em] text-amber-800">Only {Math.max(1, form.productPageLowStockThreshold || 1)} left</p> : null}
                {form.productPageShowQuantitySelector ? (
                  <div className="mt-4 flex h-9 w-28 items-center justify-between rounded-full border border-slate-300 px-3 text-xs font-black text-slate-700">
                    <span>-</span><span>1</span><span>+</span>
                  </div>
                ) : null}
                <div className={`mt-4 grid gap-2 ${form.productPagePurchaseButtonLayout === "inline" ? "sm:grid-cols-2" : ""}`}>
                  <div className={`${form.productPagePurchaseButtonSize === "large" ? "h-12 leading-[3rem]" : form.productPagePurchaseButtonSize === "compact" ? "h-9 leading-9" : "h-10 leading-10"} rounded-full bg-slate-950 text-center text-xs font-black uppercase tracking-[0.12em] text-white`}>
                    {form.productPagePrimaryCtaLabel || "Add to bag"}
                  </div>
                  {form.productPageShowBuyNow ? (
                    <div className={`${form.productPagePurchaseButtonSize === "large" ? "h-12 leading-[3rem]" : form.productPagePurchaseButtonSize === "compact" ? "h-9 leading-9" : "h-10 leading-10"} rounded-full border border-slate-950 text-center text-xs font-black uppercase tracking-[0.12em] text-slate-950`}>
                      {form.productPageBuyNowLabel || "Buy it now"}
                    </div>
                  ) : null}
                </div>
                {form.productPageShowWishlistButton ? <div className="mt-2 h-9 rounded-full border border-slate-300 text-center text-xs font-black leading-9 text-slate-700">{form.productPageWishlistLabel || "Wishlist"}</div> : null}
                {form.productPageShowTrustNotes ? (
                  <div className={`mt-4 grid gap-2 ${form.productPageTrustBlockLayout === "inline" ? "grid-cols-1" : "grid-cols-2"}`}>
                    {normalizeTrustBlocks(form.productPageTrustBlocks, form).filter((block) => block.enabled).slice(0, 4).map((block) => (
                      <div key={block.id} className={`${form.productPageTrustBlockLayout === "cards" ? "rounded-xl border border-slate-200 bg-slate-50 px-2 py-2" : "border-t border-slate-200 pt-2"} text-[9px]`}>
                        <p className="font-black uppercase tracking-[0.12em] text-slate-700">{block.title}</p>
                        <p className="mt-1 line-clamp-2 font-semibold leading-4 text-slate-500">{block.text || "From your settings"}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200 text-xs font-semibold text-slate-600">
                  {form.productPageShowAttributes && form.productPageAttributesDisplayMode === "accordion" && sample.attributes.length ? <p className="py-2">{form.productPageAttributesTitle || "Specifications"}</p> : null}
                  <p className="py-2">Description</p>
                  {form.productPageShowShippingInfo ? <p className="py-2">{form.productPageShippingInfoTitle || "Delivery"}</p> : null}
                  {form.productPageShowCareInfo ? <p className="py-2">{form.productPageCareInfoTitle || "Care"}</p> : null}
                  {form.productPageShowSku || form.productPageShowCategoryMeta || form.productPageShowTags ? <p className="py-2">Product information</p> : null}
                </div>
                {form.productPageShowAttributes && form.productPageAttributesDisplayMode !== "accordion" && sample.attributes.length ? (
                  <PreviewAttributes
                    attributes={sample.attributes}
                    title={form.productPageAttributesTitle || "Specifications"}
                    displayMode={form.productPageAttributesDisplayMode}
                    showGroups={form.productPageShowAttributeGroups}
                  />
                ) : null}
              </div>
            </div>
            {form.productPageShowRelatedProducts ? (
              <div className="border-t border-slate-200 p-4">
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-slate-400">{form.productPageRelatedEyebrow || "Complete the look"}</p>
                <p className="mt-1 text-sm font-black text-slate-950">{form.productPageRelatedTitle || "You may also like"}</p>
                {form.productPageRelatedDescription ? <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">{form.productPageRelatedDescription}</p> : null}
                <div className={`mt-3 ${form.productPageRelatedLayout === "carousel" ? "flex snap-x gap-2 overflow-x-auto pb-1" : "grid gap-2"} ${form.productPageRelatedLayout === "grid" ? (form.productPageRelatedMobileColumns === 1 ? "grid-cols-1" : "grid-cols-2") : ""}`}>
                  {Array.from({ length: Math.min(6, form.productPageRelatedLimit || 4) }).map((_, item) => (
                    <div key={item} className={`${form.productPageRelatedLayout === "carousel" ? "w-24 shrink-0 snap-start" : ""}`}>
                      <div className="aspect-[4/5] rounded-lg bg-slate-200" />
                      <div className="mt-1 h-2 w-4/5 rounded bg-slate-200" />
                      {form.productPageRelatedShowPrice ? <div className="mt-1 h-2 w-1/2 rounded bg-slate-100" /> : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </aside>
  );
}

function PreviewInfoBlock({
  block,
  sample
}: {
  block: ProductInfoBlock;
  sample: (typeof samples)[SampleProfile];
}) {
  const definition = productInfoBlockDefinitionMap.get(block.id);
  const label = block.customLabel || definition?.defaultLabel || "";

  if (block.id === "productLabel" && label) {
    return <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{label}</p>;
  }
  if (block.id === "title") {
    return <h3 className="text-xl font-black leading-tight text-slate-950">{sample.title}</h3>;
  }
  if (block.id === "shortDescription" && sample.description) {
    return <p className="text-xs leading-5 text-slate-500">{sample.description}</p>;
  }
  if (block.id === "price") {
    return (
      <div className="flex flex-wrap items-end gap-2">
        <p className="text-2xl font-black text-slate-950">{sample.price}</p>
        {sample.compareAtPrice ? <p className="pb-0.5 text-xs font-bold text-slate-400 line-through">{sample.compareAtPrice}</p> : null}
      </div>
    );
  }
  if (block.id === "discountBadge" && sample.discountLabel) {
    return <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-red-700">{label ? `${label} ${sample.discountLabel}` : sample.discountLabel}</span>;
  }
  if (block.id === "category" && sample.category) {
    return <p className="text-[11px] font-black uppercase tracking-[0.14em] text-slate-500"><span className="text-slate-400">{label}:</span> {sample.category}</p>;
  }
  if (block.id === "sku" && sample.sku) {
    return <p className="text-[11px] font-black uppercase tracking-[0.14em] text-slate-500"><span className="text-slate-400">{label}:</span> {sample.sku}</p>;
  }
  if (block.id === "tags" && sample.tags.length) {
    return <div className="flex flex-wrap gap-1.5">{sample.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-500">{tag}</span>)}</div>;
  }
  if (block.id === "stockStatus") {
    return <p className="text-[11px] font-black uppercase tracking-[0.14em] text-emerald-700"><span className="text-slate-400">{label}:</span> {sample.stockLabel}</p>;
  }
  if (block.id === "wishlist") {
    return <div className="h-10 rounded-full border border-slate-300 text-center text-xs font-black leading-10 text-slate-700">{label || "Wishlist"}</div>;
  }
  if (block.id === "supportLink") {
    return <p className="text-xs font-bold text-slate-600 underline decoration-slate-300 underline-offset-4">{label || "Ask about this product"}</p>;
  }
  return null;
}

function PreviewAttributes({ attributes, title, displayMode, showGroups }: { attributes: SampleAttribute[]; title: string; displayMode: AttributeDisplayMode; showGroups: boolean }) {
  const groups = attributes.reduce<Array<{ label: string; attributes: SampleAttribute[] }>>((collection, attribute) => {
    const label = showGroups ? attribute.group : title;
    const existing = collection.find((group) => group.label === label);
    if (existing) {
      existing.attributes.push(attribute);
      return collection;
    }
    return [...collection, { label, attributes: [attribute] }];
  }, []);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <div className={displayMode === "stacked" ? "mt-3 grid gap-2" : "mt-3 space-y-3"}>
        {groups.map((group) => (
          <section key={group.label}>
            {showGroups ? <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">{group.label}</p> : null}
            <dl className={displayMode === "stacked" ? "mt-2 grid gap-2" : "mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-100"}>
              {group.attributes.map((attribute) => (
                <div key={`${group.label}-${attribute.label}`} className={displayMode === "stacked" ? "rounded-lg bg-slate-50 px-3 py-2" : "grid grid-cols-[88px_minmax(0,1fr)] gap-2 px-3 py-2"}>
                  <dt className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{attribute.label}</dt>
                  <dd className="min-w-0 text-xs font-semibold leading-5 text-slate-700">{attribute.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}

function PreviewOptions({ label, values, helper = "" }: { label: string; values: string[]; helper?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
        <span>{label}</span>
        {helper ? <span className="text-slate-900">{helper}</span> : null}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.map((value) => <span key={value} className="rounded-full border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700">{value}</span>)}
      </div>
    </div>
  );
}

function SupportNote({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl border border-sky-500/20 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-200">
      {children}
    </div>
  );
}

function StatusBanner({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  const style = tone === "success" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300";
  return <div className={`mx-3 mt-4 max-w-[1500px] rounded-2xl border px-4 py-3 text-sm font-bold sm:mx-4 lg:mx-auto ${style}`}>{children}</div>;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-48 animate-pulse rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="h-5 w-48 rounded bg-zinc-800" />
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="h-24 rounded-2xl bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
