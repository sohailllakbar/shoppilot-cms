"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { notifyCartUpdated } from "./CartActionLink";
import { ProductCard } from "./ProductCard";
import { WishlistHeartButton } from "./WishlistHeartButton";
import { notifyWishlistUpdated } from "./WishlistActionLink";
import {
  categoryName,
  fallbackImage,
  formatMoney,
  getCustomerToken,
  requestStorefrontApi,
  type Product
} from "../lib/storefront";

type DetailSettings = {
  storeName: string;
  currency: string;
  currencySymbol: string;
  deliveryFee?: number;
  freeDeliveryThreshold?: number;
  cashOnDeliveryEnabled?: boolean;
  returnPolicyUrl?: string;
  productPageTemplate?: "balanced" | "editorial" | "compact";
  productPageBreadcrumbStyle?: "minimal" | "boutique" | "editorial";
  productPageMediaLayout?: "thumbs_left" | "thumbs_bottom" | "clean";
  productPageImageFit?: "cover" | "contain";
  productPageImageAspectRatio?: "portrait" | "square" | "landscape" | "natural";
  productPageZoomMode?: "hover" | "click" | "disabled";
  productPageShowThumbnails?: boolean;
  productPageBadgePosition?: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  productPageMobileGalleryMode?: "thumbnails" | "swipe_only";
  productPageInfoStyle?: "clean" | "card" | "editorial";
  productPagePrimaryCtaLabel?: string;
  productPageShowBuyNow?: boolean;
  productPageBuyNowLabel?: string;
  productPageShowWishlistButton?: boolean;
  productPageWishlistLabel?: string;
  productPageShowQuantitySelector?: boolean;
  productPageCartFeedbackStyle?: "inline" | "toast" | "redirect";
  productPageSoldOutLabel?: string;
  productPageShowLowStockMessage?: boolean;
  productPageLowStockThreshold?: number;
  productPagePurchaseButtonLayout?: "stacked" | "inline";
  productPagePurchaseButtonSize?: "compact" | "standard" | "large";
  productPageBackLinkLabel?: string;
  productPageProductLabel?: string;
  productPageRelatedTitle?: string;
  productPageRelatedEyebrow?: string;
  productPageRelatedDescription?: string;
  productPageRelatedSource?: "same_category" | "latest" | "featured";
  productPageRelatedLimit?: number;
  productPageRelatedLayout?: "grid" | "carousel";
  productPageRelatedDesktopColumns?: number;
  productPageRelatedMobileColumns?: number;
  productPageRelatedShowPrice?: boolean;
  productPageRelatedShowWishlist?: boolean;
  productPageRelatedShowViewAll?: boolean;
  productPageStickyBuyEnabled?: boolean;
  productPageShowTrustNotes?: boolean;
  productPageShowRelatedProducts?: boolean;
  productPageDefaultProductType?: "general" | "clothing" | "shoes" | "handbag" | "accessories";
  productPageShowSizeGuide?: boolean;
  productPageSizeGuideLabel?: string;
  productPageSizeGuideUrl?: string;
  productPageShowSku?: boolean;
  productPageShowCategoryMeta?: boolean;
  productPageShowTags?: boolean;
  productPageShowCareInfo?: boolean;
  productPageCareInfoTitle?: string;
  productPageCareInfoText?: string;
  productPageShowShippingInfo?: boolean;
  productPageShippingInfoTitle?: string;
  productPageShippingInfoText?: string;
  productPageShowAskQuestion?: boolean;
  productPageTrustBlockLayout?: "compact" | "cards" | "inline";
  productPageTrustBlocks?: ProductPageTrustBlock[];
  productPageShowAttributes?: boolean;
  productPageAttributesTitle?: string;
  productPageAttributesDisplayMode?: "table" | "stacked" | "accordion";
  productPageShowAttributeGroups?: boolean;
  productPageShowVariantSummary?: boolean;
  productPageVariantSummaryLabel?: string;
  productPageMobileAttributesMode?: "accordion" | "stacked";
  productPageInfoBlocks?: ProductInfoBlock[];
  productPageInfoSections?: ProductPageInfoSection[];
};

type ProductPageInfoSectionId = "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";

type ProductPageInfoSection = {
  id: ProductPageInfoSectionId;
  enabled?: boolean;
  order?: number;
  label?: string;
  displayMode?: "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
  defaultOpen?: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

type ProductPageTrustBlockId = "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";

type ProductPageTrustBlock = {
  id: ProductPageTrustBlockId;
  enabled?: boolean;
  order?: number;
  title?: string;
  text?: string;
  icon?: "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
  settings?: Record<string, unknown>;
};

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
  enabled?: boolean;
  order?: number;
  customLabel?: string;
  settings?: Record<string, unknown>;
};

type ProductInfoBlockDefinition = {
  id: ProductInfoBlockId;
  defaultLabel: string;
  required?: boolean;
};

const productInfoBlockDefinitions: ProductInfoBlockDefinition[] = [
  { id: "productLabel", defaultLabel: "Product detail" },
  { id: "title", defaultLabel: "Product title", required: true },
  { id: "shortDescription", defaultLabel: "Short description" },
  { id: "price", defaultLabel: "Price", required: true },
  { id: "discountBadge", defaultLabel: "Save" },
  { id: "category", defaultLabel: "Category" },
  { id: "stockStatus", defaultLabel: "Availability" },
  { id: "wishlist", defaultLabel: "Wishlist" },
  { id: "sku", defaultLabel: "SKU" },
  { id: "tags", defaultLabel: "Tags" },
  { id: "supportLink", defaultLabel: "Ask about this product" }
];

const productInfoBlockDefinitionMap = new Map(productInfoBlockDefinitions.map((block) => [block.id, block]));

const defaultInfoSections: Required<Pick<ProductPageInfoSection, "id" | "enabled" | "order" | "label" | "displayMode" | "defaultOpen" | "content">>[] = [
  { id: "description", enabled: true, order: 0, label: "Description", displayMode: "accordion", defaultOpen: true, content: "" },
  { id: "sizeGuide", enabled: true, order: 1, label: "Size guide", displayMode: "accordion", defaultOpen: false, content: "" },
  { id: "shipping", enabled: true, order: 2, label: "Shipping", displayMode: "accordion", defaultOpen: false, content: "" },
  { id: "returns", enabled: true, order: 3, label: "Returns & exchange", displayMode: "accordion", defaultOpen: false, content: "" },
  { id: "care", enabled: true, order: 4, label: "Care instructions", displayMode: "accordion", defaultOpen: false, content: "" },
  { id: "specifications", enabled: true, order: 5, label: "Specifications", displayMode: "spec_table", defaultOpen: false, content: "" },
  { id: "faqs", enabled: false, order: 6, label: "FAQs", displayMode: "accordion", defaultOpen: false, content: "" },
  { id: "reviews", enabled: false, order: 7, label: "Reviews", displayMode: "stacked", defaultOpen: false, content: "" },
  { id: "dynamicAttributes", enabled: true, order: 8, label: "Product attributes", displayMode: "spec_table", defaultOpen: false, content: "" }
];

const normalizeInfoSections = (sections: ProductPageInfoSection[] | undefined) => {
  const saved = new Map<ProductPageInfoSectionId, ProductPageInfoSection>();
  sections?.forEach((section) => {
    if (defaultInfoSections.some((item) => item.id === section.id)) saved.set(section.id, section);
  });
  return defaultInfoSections
    .map((section) => ({ ...section, ...saved.get(section.id) }))
    .sort((first, second) => (first.order ?? 0) - (second.order ?? 0));
};

const defaultTrustBlocks: Required<Pick<ProductPageTrustBlock, "id" | "enabled" | "order" | "title" | "text" | "icon">>[] = [
  { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "Fast delivery options are shown at checkout.", icon: "truck" },
  { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "Eligible items can be exchanged according to store policy.", icon: "refresh" },
  { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield" },
  { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support" },
  { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge" },
  { id: "payment", enabled: true, order: 5, title: "Payment options", text: "Available payment methods appear during checkout.", icon: "payment" }
];

const normalizeTrustBlocks = (blocks: ProductPageTrustBlock[] | undefined, settings: DetailSettings, currency: string) => {
  const saved = new Map<ProductPageTrustBlockId, ProductPageTrustBlock>();
  blocks?.forEach((block) => {
    if (defaultTrustBlocks.some((item) => item.id === block.id)) saved.set(block.id, block);
  });
  const hasSavedBlocks = Boolean(blocks?.length);

  return defaultTrustBlocks
    .map((block) => {
      const savedBlock = saved.get(block.id);
      const dynamicText =
        block.id === "delivery" && settings.freeDeliveryThreshold
          ? `Free over ${formatMoney(settings.freeDeliveryThreshold, currency)}`
          : block.id === "payment" && settings.cashOnDeliveryEnabled
            ? "Cash on delivery available"
            : "";
      const legacyTitle =
        block.id === "delivery" ? settings.productPageShippingInfoTitle :
        block.id === "support" ? settings.productPageCareInfoTitle :
        undefined;
      const legacyText =
        block.id === "delivery" ? settings.productPageShippingInfoText :
        block.id === "support" ? settings.productPageCareInfoText :
        undefined;
      const legacyEnabled =
        block.id === "delivery" ? settings.productPageShowShippingInfo !== false :
        block.id === "support" ? settings.productPageShowAskQuestion !== false :
        block.id === "guarantee" ? false :
        block.enabled;

      return {
        ...block,
        ...savedBlock,
        enabled: savedBlock?.enabled ?? (hasSavedBlocks ? block.enabled : legacyEnabled),
        title: savedBlock?.title || legacyTitle || block.title,
        text: savedBlock?.text || dynamicText || legacyText || block.text,
        icon: savedBlock?.icon || block.icon
      };
    })
    .sort((first, second) => (first.order ?? 0) - (second.order ?? 0));
};

const normalizeProductInfoBlocks = (blocks: ProductInfoBlock[] | undefined, settings: DetailSettings) => {
  const existing = new Map<ProductInfoBlockId, ProductInfoBlock>();
  blocks?.forEach((block) => {
    if (productInfoBlockDefinitionMap.has(block.id)) existing.set(block.id, block);
  });
  const hasSavedBlocks = existing.size > 0;

  return productInfoBlockDefinitions
    .map((definition, index) => {
      const saved = existing.get(definition.id);
      const legacyEnabled =
        definition.id === "sku" ? settings.productPageShowSku !== false :
        definition.id === "category" ? settings.productPageShowCategoryMeta !== false :
        definition.id === "tags" ? settings.productPageShowTags !== false :
        definition.id === "supportLink" ? settings.productPageShowAskQuestion !== false :
        true;
      const legacyLabel =
        definition.id === "productLabel" ? settings.productPageProductLabel :
        definition.id === "wishlist" ? settings.productPageWishlistLabel :
        undefined;

      return {
        id: definition.id,
        enabled: definition.required ? true : saved?.enabled ?? (hasSavedBlocks ? true : legacyEnabled),
        order: typeof saved?.order === "number" ? saved.order : index,
        customLabel: saved?.customLabel ?? legacyLabel ?? definition.defaultLabel,
        settings: saved?.settings ?? {}
      };
    })
    .sort((first, second) => first.order - second.order)
    .map((block, index) => ({ ...block, order: index }));
};

type NormalizedProductOption = {
  id: string;
  name: string;
  key: string;
  type: "select" | "button" | "color";
  required: boolean;
  showOnStorefront: boolean;
  supportLabel: string;
  supportUrl: string;
  order: number;
  source: "definition" | "legacy" | "custom";
  choices: Array<{
    id: string;
    label: string;
    value: string;
    colorHex: string;
    image: string;
    order: number;
    enabled: boolean;
  }>;
};

const normalizeProductOptions = (product: Product): NormalizedProductOption[] => {
  const savedOptions = (product.options ?? [])
    .filter((option) => option.showOnStorefront !== false && option.choices?.some((choice) => choice.enabled !== false))
    .map((option, order) => ({
      id: option.id,
      name: option.name,
      key: option.key,
      type: option.type,
      required: option.required !== false,
      showOnStorefront: option.showOnStorefront !== false,
      supportLabel: option.supportLabel ?? "",
      supportUrl: option.supportUrl ?? "",
      order: option.order ?? order,
      source: option.source ?? "custom",
      choices: option.choices.map((choice, choiceOrder) => ({
        id: choice.id,
        label: choice.label,
        value: choice.value,
        colorHex: choice.colorHex ?? "",
        image: choice.image ?? "",
        order: choice.order ?? choiceOrder,
        enabled: choice.enabled !== false
      }))
    }));

  if (savedOptions.length) {
    return savedOptions.sort((first, second) => (first.order ?? 0) - (second.order ?? 0));
  }

  const legacyOptions = [];
  if (product.sizes?.length) {
    legacyOptions.push({
      id: "size",
      name: "Select size",
      key: "size",
      type: "button" as const,
      required: true,
      showOnStorefront: true,
      supportLabel: "",
      supportUrl: "",
      order: 0,
      source: "legacy" as const,
      choices: product.sizes.map((size, order) => ({ id: slugifyOption(size), label: size, value: slugifyOption(size), colorHex: "", image: "", order, enabled: true }))
    });
  }
  if (product.colors?.length) {
    legacyOptions.push({
      id: "color",
      name: "Select color",
      key: "color",
      type: "color" as const,
      required: true,
      showOnStorefront: true,
      supportLabel: "",
      supportUrl: "",
      order: 1,
      source: "legacy" as const,
      choices: product.colors.map((color, order) => ({ id: slugifyOption(color), label: color, value: slugifyOption(color), colorHex: "", image: "", order, enabled: true }))
    });
  }
  return legacyOptions;
};

const slugifyOption = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "option";

const buildSelectedOptionSnapshots = (options: ReturnType<typeof normalizeProductOptions>, selectedOptions: Record<string, string>): SelectedOptionSnapshot[] =>
  options.flatMap((option) => {
    const selectedValue = selectedOptions[option.id];
    const choice = option.choices.find((item) => item.id === selectedValue);
    return choice ? [{ optionId: option.id, optionLabel: option.name, valueId: choice.id, valueLabel: choice.label }] : [];
  });

const buildOptionSignature = (selectedOptions: SelectedOptionSnapshot[]) =>
  selectedOptions
    .map((option) => `${option.optionId}:${option.valueId}`)
    .sort()
    .join("|");

const resolveVariantForSelection = (product: Product, optionSnapshots: SelectedOptionSnapshot[]) => {
  const variants = (product.variants ?? []).filter((variant) => variant.enabled !== false);
  if (!variants.length || !optionSnapshots.length) return null;
  const signature = buildOptionSignature(optionSnapshots);

  return variants.find((variant) => variant.optionSignature === signature) ?? null;
};

const hasVariantMatrix = (product: Product) => Boolean(product.variants?.some((variant) => variant.enabled !== false));

const buildInitialSelectedOptions = (product: Product, options: ReturnType<typeof normalizeProductOptions>) => {
  const requiredOptions = options.filter((option) => option.required !== false);
  const nextSelections: Record<string, string> = {};
  if (!requiredOptions.length) return nextSelections;

  const inStockVariant = (product.variants ?? [])
    .filter((variant) => variant.enabled !== false && variant.stock > 0)
    .find((variant) => {
      const variantChoices = new Map(variant.optionValues.map((value) => [value.optionId, value.valueId]));
      return requiredOptions.every((option) => {
        const valueId = variantChoices.get(option.id);
        return Boolean(valueId && option.choices.some((choice) => choice.enabled !== false && choice.id === valueId));
      });
    });

  if (inStockVariant) {
    const variantChoices = new Map(inStockVariant.optionValues.map((value) => [value.optionId, value.valueId]));
    requiredOptions.forEach((option) => {
      const valueId = variantChoices.get(option.id);
      if (valueId) nextSelections[option.id] = valueId;
    });
    return nextSelections;
  }

  requiredOptions.forEach((option) => {
    const firstChoice = option.choices.find((choice) => choice.enabled !== false);
    if (firstChoice) nextSelections[option.id] = firstChoice.id;
  });

  return nextSelections;
};

const isChoiceUnavailable = (
  product: Product,
  options: ReturnType<typeof normalizeProductOptions>,
  selectedOptions: Record<string, string>,
  optionId: string,
  valueId: string
) => {
  const variants = (product.variants ?? []).filter((variant) => variant.enabled !== false && variant.stock > 0);
  if (!variants.length) return false;

  const nextSelected = { ...selectedOptions, [optionId]: valueId };
  const requiredOptionIds = options.filter((option) => option.required !== false).map((option) => option.id);

  return !variants.some((variant) => {
    const variantMap = new Map(variant.optionValues.map((value) => [value.optionId, value.valueId]));

    return requiredOptionIds.every((requiredOptionId) => {
      const selectedValue = nextSelected[requiredOptionId];
      return !selectedValue || variantMap.get(requiredOptionId) === selectedValue;
    });
  });
};

const visibleAttributes = (product: Product) =>
  (product.attributes ?? [])
    .filter((attribute) => attribute.showOnStorefront !== false && formatProductAttributeValue(attribute))
    .sort((first, second) => (first.order ?? 0) - (second.order ?? 0));

const formatProductAttributeValue = (attribute: NonNullable<Product["attributes"]>[number]) => {
  if (attribute.type === "measurement") {
    if (!attribute.measurement || !Number.isFinite(attribute.measurement.value)) return "";
    return `${attribute.measurement.value} ${attribute.measurement.unit}`.trim();
  }
  if (Array.isArray(attribute.value)) return attribute.value.filter(Boolean).join(", ");
  if (typeof attribute.value === "boolean") return attribute.value ? "Yes" : "No";
  if (typeof attribute.value === "number") return Number.isFinite(attribute.value) ? `${attribute.value}${attribute.unit ? ` ${attribute.unit}` : ""}` : "";
  if (typeof attribute.value === "string") return attribute.value.trim();
  return "";
};

type ProductDetailExperienceProps = {
  product: Product;
  relatedProducts: Product[];
  settings: DetailSettings;
};

type Notice = {
  tone: "success" | "warning" | "error";
  text: string;
};

type SelectedOptionSnapshot = {
  optionId: string;
  optionLabel: string;
  valueId: string;
  valueLabel: string;
};

type AttributeDisplayMode = "table" | "stacked" | "accordion";

export function ProductDetailExperience({ product, relatedProducts, settings }: ProductDetailExperienceProps) {
  const router = useRouter();
  const images = useMemo(() => (product.images?.length ? product.images : [fallbackImage]), [product.images]);
  const [activeImage, setActiveImage] = useState(images[0] || fallbackImage);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [isCartSaving, setIsCartSaving] = useState(false);
  const [isWishlistSaving, setIsWishlistSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const buyPanelRef = useRef<HTMLDivElement | null>(null);

  const currency = settings.currencySymbol || settings.currency || "PKR";
  const productOptions = useMemo(() => normalizeProductOptions(product), [product]);
  const selectedOptionSnapshots = useMemo(() => buildSelectedOptionSnapshots(productOptions, selectedOptions), [productOptions, selectedOptions]);
  const selectedVariant = useMemo(() => resolveVariantForSelection(product, selectedOptionSnapshots), [product, selectedOptionSnapshots]);
  const usesVariantMatrix = hasVariantMatrix(product);
  const variantPrice = selectedVariant?.price ?? null;
  const variantDiscountPrice = selectedVariant?.discountPrice ?? null;
  const effectiveOriginalPrice = variantPrice ?? product.price;
  const currentPrice = variantPrice !== null ? variantDiscountPrice ?? variantPrice : product.discountPrice ?? product.price;
  const hasDiscount = variantPrice !== null ? variantDiscountPrice !== null && variantDiscountPrice !== undefined : product.discountPrice !== null && product.discountPrice !== undefined;
  const effectiveStock = selectedVariant?.stock ?? product.stock;
  const maxPurchasableQuantity = Math.max(effectiveStock, 1);
  const canBuy = usesVariantMatrix ? Boolean(selectedVariant && selectedVariant.stock > 0) : product.stock > 0;
  const category = categoryName(product.category);
  const stockLabel = canBuy ? `${effectiveStock} in stock` : usesVariantMatrix && !selectedVariant ? "Choose available options" : "Sold out";
  const primaryCtaLabel = settings.productPagePrimaryCtaLabel || "Add to bag";
  const buyNowLabel = settings.productPageBuyNowLabel || "Buy it now";
  const wishlistLabel = settings.productPageWishlistLabel || "Wishlist";
  const soldOutLabel = settings.productPageSoldOutLabel || "Sold out";
  const showBuyNow = settings.productPageShowBuyNow !== false;
  const showWishlistButton = settings.productPageShowWishlistButton !== false;
  const showQuantitySelector = settings.productPageShowQuantitySelector !== false;
  const cartFeedbackStyle = settings.productPageCartFeedbackStyle || "inline";
  const showLowStockMessage = settings.productPageShowLowStockMessage !== false;
  const lowStockThreshold = Math.max(0, settings.productPageLowStockThreshold ?? 5);
  const purchaseButtonLayout = settings.productPagePurchaseButtonLayout || "stacked";
  const purchaseButtonSize = settings.productPagePurchaseButtonSize || "standard";
  const cartButtonLabel = isCartSaving ? "Adding..." : canBuy ? primaryCtaLabel : soldOutLabel;
  const lowStockLabel = canBuy && showLowStockMessage && effectiveStock > 0 && effectiveStock <= lowStockThreshold ? `Only ${effectiveStock} left` : "";
  const discountPercent = hasDiscount && effectiveOriginalPrice > 0 ? Math.round(((effectiveOriginalPrice - currentPrice) / effectiveOriginalPrice) * 100) : 0;
  const savingsLabel = discountPercent > 0 ? `${discountPercent}% off` : "";
  const hasVariants = productOptions.length > 0;
  const template = settings.productPageTemplate || "balanced";
  const mediaLayout = settings.productPageMediaLayout || "thumbs_left";
  const showGalleryThumbnails = settings.productPageShowThumbnails !== false;
  const infoStyle = settings.productPageInfoStyle || "clean";
  const showThumbsLeft = showGalleryThumbnails && mediaLayout === "thumbs_left" && images.length > 1;
  const showThumbsBottom = showGalleryThumbnails && mediaLayout === "thumbs_bottom" && images.length > 1;
  const showTrustNotes = settings.productPageShowTrustNotes !== false;
  const trustBlocks = normalizeTrustBlocks(settings.productPageTrustBlocks, settings, currency).filter((block) => block.enabled !== false);
  const trustBlockLayout = settings.productPageTrustBlockLayout || "compact";
  const showRelatedProducts = settings.productPageShowRelatedProducts !== false;
  const relatedLayout = settings.productPageRelatedLayout || "grid";
  const relatedDesktopColumns = Math.min(5, Math.max(2, settings.productPageRelatedDesktopColumns ?? 4));
  const relatedMobileColumns = Math.min(2, Math.max(1, settings.productPageRelatedMobileColumns ?? 2));
  const relatedGridClass = [
    relatedMobileColumns === 1 ? "grid-cols-1" : "grid-cols-2",
    relatedDesktopColumns === 2 ? "lg:grid-cols-2" : relatedDesktopColumns === 3 ? "lg:grid-cols-3" : relatedDesktopColumns === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"
  ].join(" ");
  const stickyBuyEnabled = settings.productPageStickyBuyEnabled !== false;
  const showSizeGuide = settings.productPageShowSizeGuide !== false && Boolean(product.sizes?.length);
  const showCareInfo = settings.productPageShowCareInfo !== false;
  const showShippingInfo = settings.productPageShowShippingInfo !== false;
  const productInfoBlocks = normalizeProductInfoBlocks(settings.productPageInfoBlocks, settings).filter((block) => block.enabled && (showWishlistButton || block.id !== "wishlist"));
  const productAttributes = visibleAttributes(product);
  const showAttributes = settings.productPageShowAttributes !== false;
  const attributesTitle = settings.productPageAttributesTitle?.trim() || "Specifications";
  const showAttributeGroups = settings.productPageShowAttributeGroups !== false;
  const showVariantSummary = settings.productPageShowVariantSummary !== false;
  const variantSummaryLabel = settings.productPageVariantSummaryLabel?.trim() || "Selected options";
  const mobileAttributesMode = settings.productPageMobileAttributesMode || "accordion";
  const infoSections = normalizeInfoSections(settings.productPageInfoSections).filter((section) => section.enabled !== false);
  const productGridClass = template === "editorial" ? "lg:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.92fr)]" : template === "compact" ? "lg:grid-cols-[minmax(0,0.92fr)_minmax(380px,1.08fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.95fr)]";
  const infoPanelClass = infoStyle === "card"
    ? "rounded-3xl bg-white p-5 shadow-[0_20px_60px_rgba(69,48,27,0.09)] ring-1 ring-[#e8dfd2] sm:p-6 lg:p-7"
    : infoStyle === "editorial"
      ? "rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_50px_rgba(69,48,27,0.07)] sm:p-6 lg:p-7"
      : "rounded-3xl bg-white p-5 shadow-[0_18px_50px_rgba(69,48,27,0.07)] ring-1 ring-[#e8dfd2] sm:p-6 lg:p-7";
  const purchaseButtonHeightClass = purchaseButtonSize === "large" ? "h-14" : purchaseButtonSize === "compact" ? "h-10" : "h-12";
  const purchaseButtonTextClass = purchaseButtonSize === "compact" ? "text-xs tracking-[0.1em]" : "text-sm tracking-[0.14em]";
  const purchaseButtonGridClass = purchaseButtonLayout === "inline" && showBuyNow ? "sm:grid-cols-2" : "";

  useEffect(() => {
    setActiveImage(images[0] || fallbackImage);
  }, [images]);

  useEffect(() => {
    if (selectedVariant?.image) setActiveImage(selectedVariant.image);
  }, [selectedVariant?.image]);

  useEffect(() => {
    setSelectedOptions(buildInitialSelectedOptions(product, productOptions));
  }, [product, productOptions]);

  useEffect(() => {
    setQuantity((value) => Math.min(Math.max(1, value || 1), maxPurchasableQuantity));
  }, [maxPurchasableQuantity]);

  useEffect(() => {
    const target = buyPanelRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setShowStickyBuy(!entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const clampQuantity = (value: number) => {
    return Math.min(Math.max(1, value || 1), maxPurchasableQuantity);
  };

  const addToCart = async (redirectTo?: "/cart" | "/checkout") => {
    const token = getCustomerToken();
    setNotice(null);

    if (!token) {
      setNotice({ tone: "warning", text: "Sign in or create an account to add this product to your basket." });
      return false;
    }

    if (!canBuy) {
      setNotice({ tone: "error", text: "This product is currently out of stock." });
      return false;
    }

    const missingOption = productOptions.find((option) => option.required !== false && !selectedOptions[option.id]);
    if (missingOption) {
      setNotice({ tone: "warning", text: `Please select ${missingOption.name}.` });
      return false;
    }
    if (usesVariantMatrix && !selectedVariant) {
      setNotice({ tone: "warning", text: "This option combination is not available." });
      return false;
    }

    setIsCartSaving(true);
    try {
      await requestStorefrontApi("/api/cart", {
        method: "POST",
        body: JSON.stringify({ product: product._id, quantity, selectedOptions: selectedOptionSnapshots, selectedVariantId: selectedVariant?.id ?? "" })
      }, token);
      notifyCartUpdated();
      setNotice({ tone: "success", text: "Added to basket." });
      if (redirectTo) router.push(redirectTo);
      return true;
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Unable to add this product to basket." });
      return false;
    } finally {
      setIsCartSaving(false);
    }
  };

  const addToWishlist = async () => {
    const token = getCustomerToken();
    setNotice(null);

    if (!token) {
      setNotice({ tone: "warning", text: "Sign in or create an account to save this product." });
      return;
    }

    setIsWishlistSaving(true);
    try {
      await requestStorefrontApi("/api/wishlist", {
        method: "POST",
        body: JSON.stringify({ product: product._id })
      }, token);
      notifyWishlistUpdated();
      setNotice({ tone: "success", text: "Saved to wishlist." });
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Unable to save this product." });
    } finally {
      setIsWishlistSaving(false);
    }
  };

  return (
    <div className="bg-[#fbfaf8] pb-28 md:pb-0">
      <ProductBreadcrumb productName={product.name} settings={settings} />

      <section className={`mx-auto grid max-w-[1400px] items-start gap-8 px-4 py-6 sm:px-6 md:py-10 ${productGridClass} lg:gap-10 lg:px-8 lg:py-12`}>
        <ProductGallery
          activeImage={activeImage}
          images={images}
          productName={product.name}
          productId={product._id}
          saleLabel={product.saleLabel}
          savingsLabel={savingsLabel}
          isFeatured={Boolean(product.isFeatured)}
          showThumbsLeft={showThumbsLeft}
          showThumbsBottom={showThumbsBottom}
          imageFit={settings.productPageImageFit || "cover"}
          imageAspectRatio={settings.productPageImageAspectRatio || "portrait"}
          zoomMode={settings.productPageZoomMode || "hover"}
          badgePosition={settings.productPageBadgePosition || "top_left"}
          mobileGalleryMode={settings.productPageMobileGalleryMode || "thumbnails"}
          onSelectImage={setActiveImage}
        />

        <aside className="min-w-0 lg:self-start" ref={buyPanelRef}>
          <div className={infoPanelClass}>
            <div className="space-y-4">
              {productInfoBlocks.map((block) => (
                <ProductInfoBlockRenderer
                  key={block.id}
                  block={block}
                  product={product}
                  category={category}
                  stockLabel={stockLabel}
                  canBuy={canBuy}
                  currentPrice={currentPrice}
                  currency={currency}
                  hasDiscount={hasDiscount}
                  originalPrice={effectiveOriginalPrice}
                  sku={selectedVariant?.sku || product.sku || ""}
                  savingsLabel={savingsLabel}
                  wishlistLabel={wishlistLabel}
                  isWishlistSaving={isWishlistSaving}
                  onWishlist={() => void addToWishlist()}
                />
              ))}
            </div>

            {hasVariants ? (
              <div className="mt-6 rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-4 sm:p-5">
                {productOptions.map((option) => (
                  <ProductOptionSelector
                    key={option.id}
                    option={option}
                    selectedValue={selectedOptions[option.id] || ""}
                    onSelect={(value) => setSelectedOptions((current) => ({ ...current, [option.id]: value }))}
                    isChoiceDisabled={(value) => isChoiceUnavailable(product, productOptions, selectedOptions, option.id, value)}
                    helper={option.key === "size" && showSizeGuide ? (
                      settings.productPageSizeGuideUrl ? (
                        <Link href={settings.productPageSizeGuideUrl} className="font-bold text-slate-950 underline-offset-4 hover:underline">
                          {settings.productPageSizeGuideLabel || "Size guide"}
                        </Link>
                      ) : (
                        <span>{settings.productPageSizeGuideLabel || "Size guide"}</span>
                      )
                    ) : option.supportUrl && option.supportLabel ? (
                      <Link href={option.supportUrl} className="font-bold text-slate-950 underline-offset-4 hover:underline">
                        {option.supportLabel}
                      </Link>
                    ) : null}
                  />
                ))}
              </div>
            ) : null}

            {showVariantSummary && selectedOptionSnapshots.length ? (
              <VariantSummary
                label={variantSummaryLabel}
                selectedOptions={selectedOptionSnapshots}
                selectedSku={selectedVariant?.sku || ""}
                stockLabel={selectedVariant ? `${selectedVariant.stock} in stock` : ""}
              />
            ) : null}

            {lowStockLabel ? <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-black uppercase tracking-[0.14em] text-amber-800">{lowStockLabel}</p> : null}

            {showQuantitySelector ? <div className="mt-5">
              <p className="text-sm font-bold text-slate-900">Quantity</p>
              <div className="mt-2 flex min-h-12 w-full items-center justify-between rounded-2xl border border-slate-300 bg-white px-2 shadow-inner shadow-slate-100 sm:max-w-[180px]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={!canBuy || quantity <= 1}
                  onClick={() => setQuantity((value) => clampQuantity(value - 1))}
                  className="grid h-10 w-10 place-items-center rounded-xl text-xl font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:text-slate-300"
                >
                  -
                </button>
                <span className="min-w-8 text-center text-sm font-bold text-slate-950">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!canBuy || quantity >= maxPurchasableQuantity}
                  onClick={() => setQuantity((value) => clampQuantity(value + 1))}
                  className="grid h-10 w-10 place-items-center rounded-xl text-xl font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:text-slate-300"
                >
                  +
                </button>
              </div>
            </div> : null}

            <div className={`mt-6 grid gap-3 ${purchaseButtonGridClass}`}>
              <button
                type="button"
                disabled={!canBuy || isCartSaving}
                onClick={() => void addToCart(cartFeedbackStyle === "redirect" ? "/cart" : undefined)}
                className={`flex ${purchaseButtonHeightClass} items-center justify-center rounded-2xl bg-slate-950 px-6 font-black uppercase ${purchaseButtonTextClass} text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none`}
              >
                {cartButtonLabel}
              </button>
              {showBuyNow ? (
                <button
                  type="button"
                  disabled={!canBuy || isCartSaving}
                  onClick={() => void addToCart("/checkout")}
                  className={`flex ${purchaseButtonHeightClass} items-center justify-center rounded-2xl border border-slate-950 bg-white px-6 font-black uppercase ${purchaseButtonTextClass} text-slate-950 transition hover:-translate-y-0.5 hover:bg-slate-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:translate-y-0 disabled:border-slate-200 disabled:text-slate-300`}
                >
                  {buyNowLabel}
                </button>
              ) : null}
            </div>

            {notice ? <NoticeBox notice={notice} floating={cartFeedbackStyle === "toast"} /> : null}

            {showTrustNotes && trustBlocks.length ? (
              <ProductTrustBlocks blocks={trustBlocks} layout={trustBlockLayout} />
            ) : null}
          </div>

          <ProductLongFormSections
            sections={infoSections}
            product={product}
            settings={settings}
            attributes={productAttributes}
            showAttributes={showAttributes}
            attributesTitle={attributesTitle}
            mobileAttributesMode={mobileAttributesMode}
            showAttributeGroups={showAttributeGroups}
            showShippingInfo={showShippingInfo}
            showCareInfo={showCareInfo}
          />
        </aside>
      </section>

      {showRelatedProducts ? <section className="border-t border-[#eee5d8] bg-white">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {settings.productPageRelatedEyebrow ? <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">{settings.productPageRelatedEyebrow}</p> : null}
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-3xl">{settings.productPageRelatedTitle || "You may also like"}</h2>
              {settings.productPageRelatedDescription ? <p className="mt-2 text-sm leading-6 text-slate-500">{settings.productPageRelatedDescription}</p> : null}
            </div>
            {settings.productPageRelatedShowViewAll !== false ? <Link href="/products" className="inline-flex min-h-11 w-fit items-center justify-center rounded-2xl border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">View all</Link> : null}
          </div>
          <div className={relatedLayout === "carousel" ? "mt-8 flex snap-x gap-4 overflow-x-auto pb-3" : `mt-8 grid ${relatedGridClass} gap-4 sm:gap-5`}>
            {relatedProducts.length ? relatedProducts.map((related) => (
              <div key={related._id} className={relatedLayout === "carousel" ? "w-[72vw] max-w-[260px] shrink-0 snap-start sm:w-[240px] lg:w-[250px]" : "min-w-0"}>
                <ProductCard
                  product={related}
                  currency={currency}
                  presentation="editorial"
                  compact
                  showDescription={false}
                  showStock={false}
                  showSwatches={false}
                  showPrice={settings.productPageRelatedShowPrice !== false}
                  showWishlist={settings.productPageRelatedShowWishlist !== false}
                />
              </div>
            )) : (
              <div className="rounded-3xl border border-dashed border-[#d8cbb9] bg-[#fbfaf8] p-10 text-center text-sm font-medium text-slate-500 sm:col-span-2 lg:col-span-4">No related products found yet.</div>
            )}
          </div>
        </div>
      </section> : null}

      <div className={`product-sticky-buy fixed inset-x-0 bottom-0 z-40 border-t border-[#e8dfd2] bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-16px_40px_rgba(15,23,42,0.14)] backdrop-blur-xl transition md:hidden ${stickyBuyEnabled && showStickyBuy ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"}`}>
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-500">{product.name}</p>
            <p className="text-base font-bold text-slate-950">{formatMoney(currentPrice, currency)}</p>
          </div>
          <button
            type="button"
            disabled={!canBuy || isCartSaving}
            onClick={() => void addToCart(cartFeedbackStyle === "redirect" ? "/cart" : undefined)}
            className="min-h-11 shrink-0 rounded-2xl bg-slate-950 px-5 text-sm font-black uppercase tracking-[0.1em] text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:bg-slate-300 disabled:shadow-none"
          >
            {cartButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProductInfoBlockRenderer({
  block,
  product,
  category,
  stockLabel,
  canBuy,
  currentPrice,
  currency,
  hasDiscount,
  originalPrice,
  sku,
  savingsLabel,
  wishlistLabel,
  isWishlistSaving,
  onWishlist
}: {
  block: Required<Pick<ProductInfoBlock, "id" | "enabled" | "order" | "customLabel">> & { settings?: Record<string, unknown> };
  product: Product;
  category: string;
  stockLabel: string;
  canBuy: boolean;
  currentPrice: number;
  currency: string;
  hasDiscount: boolean;
  originalPrice: number;
  sku: string;
  savingsLabel: string;
  wishlistLabel: string;
  isWishlistSaving: boolean;
  onWishlist: () => void;
}) {
  const definition = productInfoBlockDefinitionMap.get(block.id);
  const label = block.customLabel || definition?.defaultLabel || "";

  if (block.id === "productLabel" && label) {
    return <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{label}</p>;
  }

  if (block.id === "title") {
    return <h1 className="text-[1.9rem] font-semibold leading-[1.08] tracking-[-0.015em] text-slate-950 sm:text-4xl lg:text-[2.25rem]">{product.name}</h1>;
  }

  if (block.id === "shortDescription") {
    if (!product.shortDescription) return null;
    return <p className="max-w-xl text-[15px] leading-7 text-slate-600">{product.shortDescription}</p>;
  }

  if (block.id === "price") {
    return (
      <div className="flex flex-wrap items-end gap-3 border-t border-slate-200 pt-5">
        <p className="text-3xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-4xl">{formatMoney(currentPrice, currency)}</p>
        {hasDiscount ? <p className="pb-1 text-sm font-semibold text-slate-400 line-through">{formatMoney(originalPrice, currency)}</p> : null}
      </div>
    );
  }

  if (block.id === "discountBadge") {
    if (!savingsLabel) return null;
    return <span className="inline-flex w-fit rounded-full bg-red-50 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-red-700">{label ? `${label} ${savingsLabel}` : savingsLabel}</span>;
  }

  if (block.id === "category") {
    if (!category) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em]">
        <span className="text-slate-400">{label}:</span>
        <Link href="/products" className="text-slate-500 underline-offset-4 transition hover:text-slate-950 hover:underline">{category}</Link>
      </div>
    );
  }

  if (block.id === "sku") {
    if (!sku) return null;
    return <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500"><span className="text-slate-400">{label}:</span> {sku}</p>;
  }

  if (block.id === "tags") {
    if (!product.tags?.length) return null;
    return (
      <div className="flex flex-wrap gap-2">
        {product.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{tag}</span>)}
      </div>
    );
  }

  if (block.id === "stockStatus") {
    return <p className={`text-[11px] font-black uppercase tracking-[0.18em] ${canBuy ? "text-emerald-700" : "text-red-700"}`}><span className="text-slate-400">{label}:</span> {stockLabel}</p>;
  }

  if (block.id === "wishlist") {
    return (
      <button
        type="button"
        disabled={isWishlistSaving}
        onClick={onWishlist}
        className="inline-flex min-h-11 w-fit items-center justify-center rounded-2xl border border-slate-300 px-5 text-sm font-bold text-slate-800 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:cursor-wait"
      >
        {isWishlistSaving ? "Saving..." : label || wishlistLabel}
      </button>
    );
  }

  if (block.id === "supportLink") {
    return (
      <Link href={`/contact?product=${encodeURIComponent(product.name)}`} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        <QuestionIcon />
        {label || "Ask about this product"}
      </Link>
    );
  }

  return null;
}

function ProductBreadcrumb({ productName, settings }: { productName: string; settings: DetailSettings }) {
  const style = settings.productPageBreadcrumbStyle || "minimal";
  const productLabel = settings.productPageProductLabel || "Product detail";
  const backLabel = settings.productPageBackLinkLabel || "Back to products";

  if (style === "minimal") {
    return (
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1235px] px-4 py-3 sm:px-6 lg:px-[15px]">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center justify-between gap-4">
            <ol className="flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 no-scrollbar sm:text-xs">
              <li><Link href="/" className="text-slate-500 transition hover:text-slate-950">Home</Link></li>
              <li><BreadcrumbArrow /></li>
              <li><Link href="/products" className="text-slate-500 transition hover:text-slate-950">Products</Link></li>
              <li><BreadcrumbArrow /></li>
              <li className="min-w-0"><span className="block max-w-[48vw] truncate text-slate-950 sm:max-w-[520px]" title={productName}>{productName}</span></li>
            </ol>
            <Link href="/products" className="hidden text-[11px] font-black uppercase tracking-[0.16em] text-slate-500 underline-offset-4 transition hover:text-slate-950 hover:underline md:block">
              {backLabel}
            </Link>
          </nav>
        </div>
      </section>
    );
  }

  const isEditorial = style === "editorial";
  return (
    <section className={`border-b ${isEditorial ? "border-slate-200 bg-white" : "border-[#eadfce] bg-white"}`}>
      <div className="mx-auto max-w-[1235px] px-4 py-3 sm:px-6 lg:px-[15px]">
        <nav aria-label="Breadcrumb" className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl px-3 py-2.5 sm:px-4 ${isEditorial ? "border border-slate-200 bg-white shadow-sm" : "border border-[#eadfce] bg-gradient-to-r from-[#fffaf3] via-white to-[#f7efe4] shadow-[0_14px_34px_rgba(88,62,35,0.08)]"}`}>
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/products" aria-label={backLabel} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-950 text-white shadow-sm transition hover:-translate-x-0.5 hover:bg-[#2a211a] focus:outline-none focus:ring-2 focus:ring-slate-950/20">
              <BackArrowIcon />
            </Link>
            <div className="min-w-0">
              <p className={`hidden text-[10px] font-black uppercase tracking-[0.24em] sm:block ${isEditorial ? "text-slate-400" : "text-[#9b856b]"}`}>{productLabel}</p>
              <ol className="mt-0 flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 no-scrollbar sm:mt-0.5 sm:text-xs">
                <li><Link href="/" className="rounded-full py-1 text-slate-500 transition hover:text-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15">Home</Link></li>
                <li><BreadcrumbArrow /></li>
                <li><Link href="/products" className="rounded-full py-1 text-slate-500 transition hover:text-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15">Products</Link></li>
                <li><BreadcrumbArrow /></li>
                <li className="min-w-0"><span className="block max-w-[38vw] truncate py-1 font-black text-slate-950 sm:max-w-[440px]" title={productName}>{productName}</span></li>
              </ol>
            </div>
          </div>
          <Link href="/products" className="hidden h-9 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[11px] font-black uppercase tracking-[0.16em] text-slate-800 shadow-sm ring-1 ring-[#ded1bd] transition hover:-translate-y-0.5 hover:ring-slate-950 md:inline-flex">
            {backLabel}
            <span aria-hidden="true" className="text-base leading-none">&gt;</span>
          </Link>
        </nav>
      </div>
    </section>
  );
}

function ProductGallery({
  images,
  activeImage,
  productName,
  productId,
  saleLabel,
  savingsLabel,
  isFeatured,
  showThumbsLeft,
  showThumbsBottom,
  imageFit,
  imageAspectRatio,
  zoomMode,
  badgePosition,
  mobileGalleryMode,
  onSelectImage
}: {
  images: string[];
  activeImage: string;
  productName: string;
  productId: string;
  saleLabel?: string;
  savingsLabel: string;
  isFeatured: boolean;
  showThumbsLeft: boolean;
  showThumbsBottom: boolean;
  imageFit: "cover" | "contain";
  imageAspectRatio: "portrait" | "square" | "landscape" | "natural";
  zoomMode: "hover" | "click" | "disabled";
  badgePosition: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  mobileGalleryMode: "thumbnails" | "swipe_only";
  onSelectImage: (image: string) => void;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const galleryFrameRef = useRef<HTMLButtonElement | null>(null);
  const zoomPaneRef = useRef<HTMLDivElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const visibleImages = images.slice(0, 12);
  const shouldRenderBottomThumbs = images.length > 1 && mobileGalleryMode === "thumbnails";
  const bottomThumbClass = showThumbsLeft && !showThumbsBottom ? "lg:hidden" : "";
  const canOpenLightbox = zoomMode !== "disabled";
  const canHoverZoom = zoomMode === "hover";
  const aspectClass = imageAspectRatio === "square" ? "aspect-square" : imageAspectRatio === "landscape" ? "aspect-[4/3]" : imageAspectRatio === "natural" ? "aspect-auto min-h-[420px]" : "aspect-[4/5] md:aspect-[4/3] lg:aspect-[3/4]";
  const fitClass = imageFit === "contain" ? "object-contain" : "object-cover";
  const badgePositionClass = badgePosition === "top_right" ? "right-3 top-3 sm:right-4 sm:top-4" : badgePosition === "bottom_left" ? "bottom-3 left-3 sm:bottom-4 sm:left-4" : badgePosition === "bottom_right" ? "bottom-3 right-3 sm:bottom-4 sm:right-4" : "left-3 top-3 sm:left-4 sm:top-4";
  const activeIndex = Math.max(visibleImages.findIndex((image) => image === activeImage), 0);
  const activeZoomImage = getHighResolutionImageUrl(activeImage || fallbackImage);
  const previousIndexRef = useRef(activeIndex);
  const previousImageRef = useRef(activeZoomImage);
  const [previousSlideImage, setPreviousSlideImage] = useState("");
  const [slideDirection, setSlideDirection] = useState<"next" | "previous">("next");

  const updateZoomPosition = (clientX: number, clientY: number, currentTarget: HTMLButtonElement) => {
    if (!galleryFrameRef.current || !zoomPaneRef.current) return;
    const rect = currentTarget.getBoundingClientRect();
    const x = clamp((clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((clientY - rect.top) / rect.height, 0, 1);

    if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = window.requestAnimationFrame(() => {
      if (!galleryFrameRef.current || !zoomPaneRef.current) return;
      const xPercent = `${(x * 100).toFixed(2)}%`;
      const yPercent = `${(y * 100).toFixed(2)}%`;
      galleryFrameRef.current.style.setProperty("--zoom-x", xPercent);
      galleryFrameRef.current.style.setProperty("--zoom-y", yPercent);
      zoomPaneRef.current.style.backgroundImage = `url("${activeZoomImage}")`;
      zoomPaneRef.current.style.backgroundPosition = `${xPercent} ${yPercent}`;
      zoomPaneRef.current.style.backgroundSize = "215%";
      zoomPaneRef.current.style.opacity = "1";
    });
  };

  const updateZoom = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    updateZoomPosition(event.clientX, event.clientY, event.currentTarget);
  };

  const updateZoomWithMouse = (event: MouseEvent<HTMLButtonElement>) => {
    updateZoomPosition(event.clientX, event.clientY, event.currentTarget);
  };

  const closeZoom = () => {
    if (zoomPaneRef.current) zoomPaneRef.current.style.opacity = "0";
    if (animationFrameRef.current) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  const selectImage = (image: string) => {
    closeZoom();
    onSelectImage(image);
  };

  const showPreviousImage = () => {
    const nextIndex = activeIndex <= 0 ? visibleImages.length - 1 : activeIndex - 1;
    selectImage(visibleImages[nextIndex] || fallbackImage);
  };

  const showNextImage = () => {
    const nextIndex = activeIndex >= visibleImages.length - 1 ? 0 : activeIndex + 1;
    selectImage(visibleImages[nextIndex] || fallbackImage);
  };

  useEffect(() => {
    if (!lightboxOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft" && visibleImages.length > 1) showPreviousImage();
      if (event.key === "ArrowRight" && visibleImages.length > 1) showNextImage();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, lightboxOpen, visibleImages]);

  useEffect(() => {
    const previousIndex = previousIndexRef.current;
    if (activeIndex !== previousIndex) {
      setSlideDirection(activeIndex > previousIndex ? "next" : "previous");
      setPreviousSlideImage(previousImageRef.current);
      previousIndexRef.current = activeIndex;
      previousImageRef.current = activeZoomImage;
      const timer = window.setTimeout(() => setPreviousSlideImage(""), 420);
      return () => window.clearTimeout(timer);
    }
  }, [activeIndex, activeZoomImage]);

  return (
    <div className={`min-w-0 ${showThumbsLeft ? "lg:grid lg:grid-cols-[92px_minmax(0,1fr)] lg:gap-2" : ""}`}>
      {showThumbsLeft ? (
        <div className="order-first hidden max-h-[720px] flex-col gap-2.5 overflow-y-auto pr-0 lg:flex">
          {visibleImages.map((image, index) => (
            <GalleryThumb
              key={`${image}-${index}`}
              image={image}
              index={index}
              productName={productName}
              isActive={activeImage === image}
              onClick={() => {
                selectImage(image);
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="min-w-0">
        <div className="relative">
          <button
            ref={galleryFrameRef}
            type="button"
            aria-label={`Open larger image for ${productName}`}
            onClick={() => {
              if (canOpenLightbox) setLightboxOpen(true);
            }}
            onPointerEnter={(event) => {
              if (canHoverZoom && event.pointerType === "mouse" && zoomPaneRef.current) {
                zoomPaneRef.current.style.backgroundImage = `url("${activeZoomImage}")`;
                zoomPaneRef.current.style.opacity = "1";
              }
            }}
            onPointerMove={canHoverZoom ? updateZoom : undefined}
            onPointerLeave={closeZoom}
            onMouseEnter={(event) => {
              if (!canHoverZoom) return;
              if (zoomPaneRef.current) {
                zoomPaneRef.current.style.backgroundImage = `url("${activeZoomImage}")`;
                zoomPaneRef.current.style.opacity = "1";
              }
              updateZoomWithMouse(event);
            }}
            onMouseMove={canHoverZoom ? updateZoomWithMouse : undefined}
            onMouseLeave={closeZoom}
            className={`product-zoom-frame group relative block w-full overflow-hidden rounded-3xl bg-[#f3f0eb] text-left shadow-[0_20px_55px_rgba(69,48,27,0.1)] ring-1 ring-[#e8dfd2] focus:outline-none focus:ring-2 focus:ring-slate-950 ${canOpenLightbox ? "cursor-zoom-in" : "cursor-default"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={activeZoomImage}
              src={activeZoomImage}
              alt={productName}
              onError={(event) => {
                event.currentTarget.src = fallbackImage;
              }}
              className={`product-zoom-image ${slideDirection === "next" ? "product-image-slide-next" : "product-image-slide-previous"} ${aspectClass} w-full bg-slate-100 ${fitClass} object-center transition duration-500`}
            />
            {previousSlideImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previousSlideImage}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center ${slideDirection === "next" ? "product-image-slide-out-left" : "product-image-slide-out-right"}`}
              />
            ) : null}
            <div className={`absolute ${badgePositionClass} flex flex-wrap gap-2`}>
              {saleLabel ? <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-white">{saleLabel}</span> : null}
              {savingsLabel ? <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-950 shadow-sm">{savingsLabel}</span> : null}
              {isFeatured && !saleLabel ? <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-950 shadow-sm">Featured</span> : null}
            </div>
          </button>
          <WishlistHeartButton productId={productId} />
          <div
            ref={zoomPaneRef}
            aria-hidden="true"
            className={`product-zoom-pane pointer-events-none absolute left-[calc(100%+30px)] top-0 z-30 h-full w-[min(572px,calc(100vw-690px))] bg-[#f3f0eb] bg-no-repeat opacity-0 ring-1 ring-slate-200 transition-opacity duration-150 ${canHoverZoom ? "hidden lg:block" : "hidden"}`}
          />
        </div>

        {shouldRenderBottomThumbs ? (
          <div className={`mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar ${bottomThumbClass}`}>
            {visibleImages.map((image, index) => (
              <GalleryThumb
                key={`${image}-${index}`}
                image={image}
                index={index}
                productName={productName}
                isActive={activeImage === image}
                onClick={() => {
                  selectImage(image);
                }}
                compact
              />
            ))}
          </div>
        ) : null}
      </div>

      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image gallery`}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0];
            const start = touchStartRef.current;
            if (!touch || !start || visibleImages.length <= 1) return;
            const deltaX = touch.clientX - start.x;
            const deltaY = touch.clientY - start.y;
            if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
              if (deltaX > 0) showPreviousImage();
              else showNextImage();
            }
            touchStartRef.current = null;
          }}
        >
          <button type="button" aria-label="Close image gallery" onClick={() => setLightboxOpen(false)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-xl font-bold text-slate-950 shadow-sm">
            ×
          </button>
          {visibleImages.length > 1 ? (
            <>
              <button type="button" aria-label="Previous image" onClick={showPreviousImage} className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-xl font-bold text-slate-950 shadow-sm sm:grid">
                <BackArrowIcon />
              </button>
              <button type="button" aria-label="Next image" onClick={showNextImage} className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-xl font-bold text-slate-950 shadow-sm sm:grid">
                <svg viewBox="0 0 20 20" className="h-4 w-4 rotate-180" fill="none" aria-hidden="true">
                  <path d="M12.5 4.5 7.5 10l5 5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          ) : null}
          <div className="w-full max-w-5xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activeZoomImage} alt={productName} className="mx-auto max-h-[82vh] w-auto max-w-full object-contain" />
            {images.length > 1 ? (
              <div className="mx-auto mt-4 flex max-w-xl justify-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {visibleImages.map((image, index) => (
                  <GalleryThumb
                    key={`${image}-${index}-lightbox`}
                    image={image}
                    index={index}
                    productName={productName}
                    isActive={activeImage === image}
                    onClick={() => selectImage(image)}
                    compact
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getHighResolutionImageUrl(image: string) {
  if (!image) return fallbackImage;

  try {
    const url = new URL(image);
    if (url.hostname.includes("images.unsplash.com")) {
      url.searchParams.set("w", "1600");
      url.searchParams.set("q", "90");
      url.searchParams.set("fit", url.searchParams.get("fit") || "crop");
      return url.toString();
    }
    if (url.hostname.includes("res.cloudinary.com")) {
      return image.replace(/\/upload\/(?:[^/]+\/)?/, "/upload/f_auto,q_auto,w_1600/");
    }
  } catch {
    return image;
  }

  return image;
}

function BreadcrumbArrow() {
  return (
    <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center text-[#b8a48d]">
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
        <path d="M7.5 4.5 12.5 10l-5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function BackArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M12.5 4.5 7.5 10l5 5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.9 7.8a2.15 2.15 0 0 1 4.16.75c0 1.45-1.45 1.88-1.9 2.55-.16.24-.2.45-.2.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10 14.2h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function GalleryThumb({
  image,
  index,
  productName,
  isActive,
  onClick,
  compact = false
}: {
  image: string;
  index: number;
  productName: string;
  isActive: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={`Show product image ${index + 1}`}
      aria-current={isActive}
      onClick={onClick}
      className={`shrink-0 overflow-hidden rounded-2xl bg-white ring-1 transition duration-200 hover:opacity-100 hover:ring-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-950 ${
        compact ? "h-20 w-20" : "h-[118px] w-full"
      } ${isActive ? "opacity-100 ring-2 ring-slate-950" : "opacity-55 ring-slate-200"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={`${productName} view ${index + 1}`}
        onError={(event) => {
          event.currentTarget.src = fallbackImage;
        }}
        className="h-full w-full object-cover"
      />
    </button>
  );
}

function ProductOptionSelector({
  option,
  selectedValue,
  onSelect,
  isChoiceDisabled,
  helper = null
}: {
  option: ReturnType<typeof normalizeProductOptions>[number];
  selectedValue: string;
  onSelect: (value: string) => void;
  isChoiceDisabled: (value: string) => boolean;
  helper?: ReactNode;
}) {
  return (
    <div className="mt-4 first:mt-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-900">{option.name}</p>
        {helper ? <div className="text-xs font-semibold text-slate-500">{helper}</div> : null}
      </div>
      {option.type === "select" ? (
        <select
          value={selectedValue}
          onChange={(event) => onSelect(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
        >
          <option value="">Choose {option.name.toLowerCase()}</option>
          {option.choices.filter((choice) => choice.enabled !== false).map((choice) => (
            <option key={choice.id} value={choice.id} disabled={isChoiceDisabled(choice.id)}>
              {choice.label}{isChoiceDisabled(choice.id) ? " (unavailable)" : ""}
            </option>
          ))}
        </select>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {option.choices.filter((choice) => choice.enabled !== false).map((choice) => {
            const isSelected = selectedValue === choice.id;
            const disabled = isChoiceDisabled(choice.id);
            const swatchStyle = option.type === "color" && choice.colorHex ? { backgroundColor: choice.colorHex } : undefined;
            return (
              <button
                key={choice.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${disabled ? "Unavailable" : "Select"} ${choice.label} for ${option.name}`}
                disabled={disabled}
                onClick={() => onSelect(choice.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${
                  isSelected ? "border-slate-950 bg-slate-950 text-white" : disabled ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through" : "border-slate-300 bg-white text-slate-700 hover:border-slate-950"
                }`}
              >
                {option.type === "color" ? <span className="h-4 w-4 rounded-full border border-black/10 bg-slate-200 shadow-sm" style={swatchStyle} /> : null}
                {choice.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VariantSummary({ label, selectedOptions, selectedSku, stockLabel }: { label: string; selectedOptions: SelectedOptionSnapshot[]; selectedSku: string; stockLabel: string }) {
  return (
    <section className="mt-5 rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">{label}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedOptions.map((option) => (
              <span key={`${option.optionId}-${option.valueId}`} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200">
                {option.optionLabel}: {option.valueLabel}
              </span>
            ))}
          </div>
        </div>
        {selectedSku || stockLabel ? (
          <div className="min-w-[120px] text-right text-xs font-semibold leading-5 text-slate-500">
            {selectedSku ? <p><span className="text-slate-400">SKU</span> {selectedSku}</p> : null}
            {stockLabel ? <p className="text-emerald-700">{stockLabel}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ProductLongFormSections({
  sections,
  product,
  settings,
  attributes,
  showAttributes,
  attributesTitle,
  mobileAttributesMode,
  showAttributeGroups,
  showShippingInfo,
  showCareInfo
}: {
  sections: ProductPageInfoSection[];
  product: Product;
  settings: DetailSettings;
  attributes: ReturnType<typeof visibleAttributes>;
  showAttributes: boolean;
  attributesTitle: string;
  mobileAttributesMode: "accordion" | "stacked";
  showAttributeGroups: boolean;
  showShippingInfo: boolean;
  showCareInfo: boolean;
}) {
  const renderSectionContent = (section: ProductPageInfoSection) => {
    if (section.id === "description") {
      const text = product.description || product.shortDescription || section.content || "Product details will appear here when added in the admin catalog.";
      return <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{text}</p>;
    }

    if (section.id === "sizeGuide") {
      if (!settings.productPageShowSizeGuide || !product.sizes?.length) return null;
      return (
        <div className="space-y-3 text-sm leading-6 text-slate-600">
          <p>{section.content || "Use the available size options as a guide before ordering. If unsure, contact support before checkout."}</p>
          {settings.productPageSizeGuideUrl ? <Link href={settings.productPageSizeGuideUrl} className="font-bold text-slate-950 underline underline-offset-4">{settings.productPageSizeGuideLabel || "Open size guide"}</Link> : null}
        </div>
      );
    }

    if (section.id === "shipping") {
      if (!showShippingInfo) return null;
      return <p className="text-sm leading-7 text-slate-600">{section.content || settings.productPageShippingInfoText || "Orders are prepared with care and delivered through the store delivery setup."}</p>;
    }

    if (section.id === "returns") {
      return (
        <div className="space-y-3 text-sm leading-7 text-slate-600">
          <p>{section.content || "Exchange and return support is available for eligible items according to store policy."}</p>
          {settings.returnPolicyUrl ? <Link href={settings.returnPolicyUrl} className="font-bold text-slate-950 underline underline-offset-4">View return policy</Link> : null}
        </div>
      );
    }

    if (section.id === "care") {
      if (!showCareInfo) return null;
      return <p className="text-sm leading-7 text-slate-600">{section.content || settings.productPageCareInfoText || "Follow the product label and handle delicate materials with care."}</p>;
    }

    if (section.id === "specifications" || section.id === "dynamicAttributes") {
      if (!showAttributes || !attributes.length) return null;
      const displayMode = section.displayMode === "cards" || section.displayMode === "stacked" ? "stacked" : section.displayMode === "accordion" && mobileAttributesMode === "stacked" ? "stacked" : "table";
      return <ProductAttributesSection attributes={attributes} displayMode={displayMode} showGroups={showAttributeGroups} />;
    }

    if (section.id === "faqs") {
      return <p className="text-sm leading-7 text-slate-600">{section.content || "Product FAQs can be connected here when product-specific FAQ data is available."}</p>;
    }

    if (section.id === "reviews") {
      return <p className="text-sm leading-7 text-slate-600">{section.content || "Customer review highlights can appear here when product-specific review data is available."}</p>;
    }

    return null;
  };

  const renderableSections = sections
    .map((section) => ({
      ...section,
      label:
        section.id === "shipping" ? section.label || settings.productPageShippingInfoTitle || "Shipping" :
        section.id === "care" ? section.label || settings.productPageCareInfoTitle || "Care instructions" :
        section.id === "specifications" || section.id === "dynamicAttributes" ? section.label || attributesTitle :
        section.label || "Product information",
      content: renderSectionContent(section)
    }))
    .filter((section) => section.content);

  if (!renderableSections.length) return null;

  const hasTabs = renderableSections.some((section) => section.displayMode === "tabs");
  const hasCards = renderableSections.some((section) => section.displayMode === "cards");

  if (hasTabs) {
    return (
      <div className="mt-6 rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {renderableSections.map((section) => <span key={section.id} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600">{section.label}</span>)}
        </div>
        <div className="mt-4 space-y-5">
          {renderableSections.map((section) => <section key={section.id}><h3 className="text-sm font-black text-slate-950">{section.label}</h3><div className="mt-2">{section.content}</div></section>)}
        </div>
      </div>
    );
  }

  if (hasCards) {
    return (
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {renderableSections.map((section) => (
          <section key={section.id} className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-black text-slate-950">{section.label}</h3>
            <div className="mt-3">{section.content}</div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-6 border-y border-slate-200 bg-white">
      {renderableSections.map((section) => (
        <DetailAccordion key={section.id} title={section.label} open={section.defaultOpen}>
          {section.content}
        </DetailAccordion>
      ))}
    </div>
  );
}

function ProductAttributesSection({ attributes, displayMode, showGroups }: { attributes: ReturnType<typeof visibleAttributes>; displayMode: AttributeDisplayMode; showGroups: boolean }) {
  const groups = attributes.reduce<Array<{ label: string; attributes: typeof attributes }>>((collection, attribute) => {
    const label = showGroups ? attribute.groupLabel?.trim() || "Product details" : "Product details";
    const existing = collection.find((group) => group.label === label);
    if (existing) {
      existing.attributes.push(attribute);
      return collection;
    }
    return [...collection, { label, attributes: [attribute] }];
  }, []);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.label}>
          {showGroups ? <h3 className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">{group.label}</h3> : null}
          <dl className={displayMode === "stacked" ? "mt-3 grid gap-3 sm:grid-cols-2" : "mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200"}>
            {group.attributes.map((attribute) => {
              const value = formatProductAttributeValue(attribute);
              if (!value) return null;
              return (
                <div key={attribute.id} className={displayMode === "stacked" ? "rounded-xl border border-slate-200 bg-[#fbfaf8] px-4 py-3" : "grid gap-1 bg-white px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4"}>
                  <dt className={displayMode === "stacked" ? "text-xs font-black uppercase tracking-[0.16em] text-slate-400" : "text-sm font-bold text-slate-700"}>{attribute.label}</dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                    {attribute.type === "url" && typeof attribute.value === "string" ? (
                      <Link href={attribute.value} className="font-bold text-slate-950 underline underline-offset-4" target={attribute.value.startsWith("http") ? "_blank" : undefined} rel={attribute.value.startsWith("http") ? "noreferrer" : undefined}>
                        Open link
                      </Link>
                    ) : value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}

function NoticeBox({ notice, floating = false }: { notice: Notice; floating?: boolean }) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    error: "border-red-200 bg-red-50 text-red-700"
  };

  return (
    <div className={`${floating ? "fixed left-4 right-4 top-4 z-50 mx-auto max-w-md shadow-xl" : "mt-4"} rounded-2xl border px-4 py-3 text-sm font-semibold ${styles[notice.tone]}`}>
      {notice.text} {notice.tone === "warning" ? <Link href="/account" className="underline">Account</Link> : null}
    </div>
  );
}

function ProductTrustBlocks({ blocks, layout }: { blocks: ProductPageTrustBlock[]; layout: "compact" | "cards" | "inline" }) {
  const containerClass =
    layout === "inline"
      ? "mt-6 space-y-3 border-t border-slate-200 pt-5"
      : layout === "cards"
        ? "mt-6 grid gap-3 sm:grid-cols-2"
        : "mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-2";

  return (
    <div className={containerClass}>
      {blocks.map((block) => (
        <article
          key={block.id}
          className={
            layout === "inline"
              ? "flex items-start gap-3 rounded-xl bg-white"
              : layout === "cards"
                ? "rounded-2xl border border-slate-200 bg-[#fbfaf8] p-4 shadow-sm"
                : "rounded-xl bg-[#fbfaf8] px-4 py-3 ring-1 ring-slate-200/70"
          }
        >
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-black ${layout === "inline" ? "bg-slate-100 text-slate-700" : "bg-white text-slate-950 ring-1 ring-slate-200"}`} aria-hidden="true">
            {trustIconLabel(block.icon)}
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{block.title || "Store support"}</h3>
            {block.text ? <p className="mt-1 text-sm font-semibold leading-6 text-slate-800">{block.text}</p> : null}
          </div>
        </article>
      ))}
    </div>
  );
}

function trustIconLabel(icon: ProductPageTrustBlock["icon"]) {
  if (icon === "truck") return "D";
  if (icon === "refresh") return "R";
  if (icon === "shield") return "S";
  if (icon === "support") return "?";
  if (icon === "payment") return "$";
  return "✓";
}

function DetailAccordion({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="border-b border-slate-200 last:border-b-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center px-5 py-4 text-sm font-bold text-slate-950 marker:hidden">
        <span className="flex items-center justify-between gap-4">
          {title}
          <span aria-hidden="true" className="text-lg font-light text-slate-400">+</span>
        </span>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}
