
import { attributeText, deliveryRates, deliverySummary, galleryStrips, ownWords, productParts, productView, returnsSummary, saleEndText, selectionOfVariant, shownSections, sizeFinderFor, splitInfoBlocks, whatsappLink, type DeliveryRate, type PublicDeliveryZone } from "@shoppilot/shared";
import { BeforeAfter, PhotoStory, ProductPartBand, ProductPoints } from "@shoppilot/shared/react";
import { WhatsappIcon } from "./WhatsappIcon";
import { addToBag } from "../lib/bag";
import { Await, Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ReactNode } from "react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { notifyCartAdded, notifyCartUpdated } from "../lib/bagEvents";
import { ProductCard } from "./ProductCard";
import { ProductRating, ProductReviews } from "./ProductReviews";
import { BackInStock } from "./BackInStock";
import { DeliveryRates } from "./DeliveryRates";
import { ProductOptionSelector } from "./ProductOptionSelector";
import { productSizeChart, SizeGuideDialog, SizeTable } from "./SizeGuide";
import { SkinTypeDialog } from "./guides/SkinTypeDialog";
import { GoesWith } from "./GoesWith";
import { PersonalTextField } from "./PersonalTextField";
import { saveProduct, useIsSaved } from "../lib/wishlist";
import { useStoreType } from "../lib/storeKind";
import {
  categoryName,
  noPhotoImage,
  formatMoney,
  paymentOptions,
  type Product,
  type ProductAttributeValue,
  siteOrigin
} from "../lib/storefront";
import {
  buildInitialSelectedOptions,
  firstMissingOption,
  personalTextChoice,
  hasVariantMatrix,
  isChoiceUnavailable,
  normalizeProductOptions,
  optionLabel,
  selectOption,
  type NormalizedProductOption,
  type SelectedOptionSnapshot
} from "../lib/productOptions";
import { ShareButton } from "./ShareButton";
import { ProductGallery } from "./ProductGallery";
import { trackMoment } from "../lib/tracking";

type DetailSettings = {
  storeName: string;
  currency: string;
  currencySymbol: string;
  timezone?: string;
  deliveryFee?: number;
  freeDeliveryThreshold?: number;
  cashOnDeliveryEnabled?: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
  returnDays?: number;
  returnPolicyUrl?: string;
  socialLinks?: { whatsapp?: string };
  productPageTemplate?: "balanced" | "editorial" | "compact";
  productPageBreadcrumbStyle?: "minimal" | "boutique" | "editorial";
  productPageMediaLayout?: "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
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
  { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "", icon: "truck" },
  { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "", icon: "refresh" },
  { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield" },
  { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support" },
  { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge" },
  { id: "payment", enabled: true, order: 5, title: "Payment options", text: "", icon: "payment" }
];

const normalizeTrustBlocks = (blocks: ProductPageTrustBlock[] | undefined, settings: DetailSettings, facts: Partial<Record<ProductPageTrustBlockId, string>>) => {
  const saved = new Map<ProductPageTrustBlockId, ProductPageTrustBlock>();
  blocks?.forEach((block) => {
    if (defaultTrustBlocks.some((item) => item.id === block.id)) saved.set(block.id, block);
  });
  const hasSavedBlocks = Boolean(blocks?.length);

  return defaultTrustBlocks
    .map((block) => {
      const savedBlock = saved.get(block.id);
      const legacyTitle =
        block.id === "delivery" ? ownWords(settings.productPageShippingInfoTitle) :
        block.id === "support" ? settings.productPageCareInfoTitle :
        undefined;
      const legacyText =
        block.id === "delivery" ? ownWords(settings.productPageShippingInfoText) :
        block.id === "support" ? ownWords(settings.productPageCareInfoText) :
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
        text: ownWords(savedBlock?.text) || legacyText || facts[block.id] || block.text,
        icon: savedBlock?.icon || block.icon
      };
    })
    // Without the owner's words and without a fact there is nothing true to say.
    .filter((block) => block.text)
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

type ProductDetailExperienceProps = {
  product: Product;
  relatedProducts: Promise<Product[]>;
  settings: DetailSettings;
  zones: PublicDeliveryZone[] | null;
};

type Notice = {
  tone: "success" | "warning" | "error";
  text: string;
};

type AttributeDisplayMode = "table" | "stacked" | "accordion";

export function ProductDetailExperience({ product, relatedProducts, settings, zones }: ProductDetailExperienceProps) {
  const navigate = useNavigate();
  // A colour's own photo is in the row too, also when the owner did not add it to the product's photos.
  const images = useMemo(() => {
    const photos = new Set([...(product.images ?? []), ...(product.variants ?? []).map((variant) => variant.image)].filter((photo): photo is string => Boolean(photo)));
    return photos.size ? [...photos] : [noPhotoImage];
  }, [product.images, product.variants]);
  const [activeImage, setActiveImage] = useState(images[0] || noPhotoImage);
  const productOptions = useMemo(() => normalizeProductOptions(product), [product]);
  // An ad for one size leads to that size, with its price.
  const linkedVariant = useSearchParams()[0].get("variant");
  const firstChoices = useMemo(() => ({ ...buildInitialSelectedOptions(productOptions), ...selectionOfVariant(product, productOptions, linkedVariant) }), [product, productOptions, linkedVariant]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(firstChoices);
  const [quantity, setQuantity] = useState(1);
  const [isCartSaving, setIsCartSaving] = useState(false);
  const isSaved = useIsSaved(product._id);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [optionError, setOptionError] = useState({ id: "", text: "" });
  const offer = product.personalText;
  const [ownText, setOwnText] = useState("");
  const [textProblem, setTextProblem] = useState("");
  const [openGuide, setOpenGuide] = useState<"size" | "skin" | null>(null);
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const purchaseButtonsRef = useRef<HTMLDivElement | null>(null);

  const currency = settings.currencySymbol || settings.currency || "PKR";
  const { chosen: selectedOptionSnapshots, variant: selectedVariant, canBuy, price: currentPrice, originalPrice, hasDiscount, savingsLabel, sku, stock, stockLabel, lowStockLabel } = useMemo(
    () => productView(product, productOptions, selectedOptions, settings),
    [product, productOptions, selectedOptions, settings]
  );
  const maxPurchasableQuantity = Math.max(stock, 1);

  const viewedProduct = useRef("");
  useEffect(() => {
    // Once for each product, however often the page is drawn again.
    if (viewedProduct.current === product._id) return;
    viewedProduct.current = product._id;
    trackMoment({ kind: "view", lines: [{ id: product._id, name: product.name, price: currentPrice, quantity: 1 }] });
  }, [product, currentPrice]);
  const chosenText = selectedOptionSnapshots.map((option) => option.valueLabel).join(", ");
  const askOnWhatsapp = whatsappLink(settings.socialLinks?.whatsapp, {
    currency: settings.currency,
    text: `Hello, I have a question about ${product.name}${chosenText ? ` (${chosenText})` : ""}.\n${siteOrigin()}/products/${product.slug}`
  });
  const category = categoryName(product.category);
  const primaryCtaLabel = settings.productPagePrimaryCtaLabel || "Add to bag";
  const buyNowLabel = settings.productPageBuyNowLabel || "Buy it now";
  const wishlistLabel = settings.productPageWishlistLabel || "Wishlist";
  const soldOutLabel = settings.productPageSoldOutLabel || "Sold out";
  // A sold-out product has "Tell me when it is back" in this place.
  const showBuyNow = settings.productPageShowBuyNow !== false && product.stock > 0;
  const showWishlistButton = settings.productPageShowWishlistButton !== false;
  const showQuantitySelector = settings.productPageShowQuantitySelector !== false;
  const cartFeedbackStyle = settings.productPageCartFeedbackStyle || "inline";
  const purchaseButtonLayout = settings.productPagePurchaseButtonLayout || "stacked";
  const purchaseButtonSize = settings.productPagePurchaseButtonSize || "standard";
  const cartButtonLabel = isCartSaving ? "Adding..." : canBuy ? primaryCtaLabel : soldOutLabel;
  const hasVariants = productOptions.length > 0;
  const template = settings.productPageTemplate || "balanced";
  const strips = galleryStrips(settings, images.length);
  const showTrustNotes = settings.productPageShowTrustNotes !== false;
  const rates = zones && settings.deliveryFee !== undefined ? deliveryRates(settings, zones) : [];
  const trustBlocks = normalizeTrustBlocks(settings.productPageTrustBlocks, settings, {
    delivery: rates.length ? deliverySummary(rates, (amount) => formatMoney(amount, currency)) : "The price for your city is shown at checkout.",
    returns: returnsSummary(settings.returnDays),
    payment: paymentOptions(settings).map((method) => method.label).join(" or ")
  }).filter((block) => block.enabled !== false);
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
  const kind = useStoreType();
  const facts = useMemo(() => productParts(kind, product), [kind, product]);
  const sizeOption = productOptions.find((option) => option.key === "size");
  const sizeChart = settings.productPageShowSizeGuide !== false && sizeOption ? productSizeChart(product) : null;
  const sizeGuideLabel = settings.productPageSizeGuideLabel?.trim() || "Size guide";
  const sizeGuideUrl = settings.productPageShowSizeGuide !== false ? settings.productPageSizeGuideUrl : "";
  const sizeFinder = settings.productPageShowSizeGuide !== false ? sizeFinderFor(sizeOption, sizeChart, kind.id) : null;
  const showCareInfo = settings.productPageShowCareInfo !== false;
  const showShippingInfo = settings.productPageShowShippingInfo !== false;
  const infoBlocks = splitInfoBlocks(normalizeProductInfoBlocks(settings.productPageInfoBlocks, settings).filter((block) => block.enabled && (showWishlistButton || block.id !== "wishlist")));
  const showAttributes = settings.productPageShowAttributes !== false;
  const attributesTitle = settings.productPageAttributesTitle?.trim() || "Specifications";
  const showAttributeGroups = settings.productPageShowAttributeGroups !== false;
  const showVariantSummary = settings.productPageShowVariantSummary === true;
  const variantSummaryLabel = settings.productPageVariantSummaryLabel?.trim() || "Selected options";
  const mobileAttributesMode = settings.productPageMobileAttributesMode || "accordion";
  const infoSections = shownSections(normalizeInfoSections(settings.productPageInfoSections));
  const productGridClass = template === "editorial" ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]" : template === "compact" ? "lg:grid-cols-[minmax(0,1fr)_minmax(380px,1fr)]" : "lg:grid-cols-[minmax(0,1.3fr)_minmax(370px,1fr)]";
  const purchaseButtonHeightClass = purchaseButtonSize === "large" ? "h-[3.75rem]" : purchaseButtonSize === "compact" ? "h-11 !min-h-11" : "h-[3.25rem]";
  const quantityButtonClass = "grid h-full w-11 place-items-center text-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950 disabled:text-slate-300 disabled:hover:bg-transparent";
  const purchaseButtonGridClass = purchaseButtonLayout === "inline" && showBuyNow ? "sm:grid-cols-2" : "";

  useEffect(() => {
    setActiveImage(images[0] || noPhotoImage);
  }, [images]);

  useEffect(() => {
    if (selectedVariant?.image) setActiveImage(selectedVariant.image);
  }, [selectedVariant?.image]);

  useEffect(() => {
    setSelectedOptions(firstChoices);
    setOptionError({ id: "", text: "" });
  }, [firstChoices]);

  useEffect(() => {
    setOwnText("");
    setTextProblem("");
  }, [product._id]);

  useEffect(() => {
    setQuantity((value) => Math.min(Math.max(1, value || 1), maxPurchasableQuantity));
  }, [maxPurchasableQuantity]);

  // The phone buy bar is there whenever the main buttons are not on the screen, also before the shopper
  // reaches them, and steps aside at the footer so it never covers it.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const buttons = purchaseButtonsRef.current;
      if (!buttons) return;
      const footer = document.querySelector("footer");
      const place = buttons.getBoundingClientRect();
      const buttonsSeen = place.top < window.innerHeight && place.bottom > 0;
      const atFooter = footer ? footer.getBoundingClientRect().top < window.innerHeight : false;
      setShowStickyBuy(!buttonsSeen && !atFooter);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [product._id]);

  const clampQuantity = (value: number) => {
    return Math.min(Math.max(1, value || 1), maxPurchasableQuantity);
  };

  const addToCart = async (redirectTo?: "/cart" | "/checkout") => {
    setNotice(null);

    if (!canBuy) {
      setNotice({ tone: "error", text: "This product is currently out of stock." });
      return false;
    }

    const missingOption = firstMissingOption(productOptions, selectedOptions);
    if (missingOption) {
      // The phone buy bar can be tapped far below the options, so bring the shopper back to them.
      setOptionError({ id: missingOption.id, text: `Please choose a ${optionLabel(missingOption.name).toLowerCase()}.` });
      const group = document.getElementById(`product-option-${missingOption.id}`);
      group?.scrollIntoView({ block: "center" });
      group?.querySelector<HTMLElement>("button:not([disabled]), select")?.focus({ preventScroll: true });
      return false;
    }
    if (hasVariantMatrix(product) && !selectedVariant) {
      setNotice({ tone: "error", text: "This option combination is not available." });
      return false;
    }

    if (offer?.isRequired && !ownText.trim()) {
      setTextProblem("Please write it here first.");
      const place = document.getElementById("product-own-text");
      place?.scrollIntoView({ block: "center" });
      place?.querySelector("input")?.focus({ preventScroll: true });
      return false;
    }

    setIsCartSaving(true);
    try {
      await addToBag({ product: product._id, quantity, selectedOptions: [...selectedOptionSnapshots, ...personalTextChoice(offer, ownText)], selectedVariantId: selectedVariant?.id ?? "" }, { name: product.name, price: currentPrice });
      notifyCartUpdated();
      setNotice({ tone: "success", text: "Added to your bag." });
      if (redirectTo) navigate(redirectTo);
      else notifyCartAdded();
      return true;
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Unable to add this product to your bag." });
      return false;
    } finally {
      setIsCartSaving(false);
    }
  };

  const choose = (optionId: string, valueId: string) => {
    setOptionError({ id: "", text: "" });
    setSelectedOptions((current) => selectOption(product, productOptions, current, optionId, valueId));
  };

  const changeWishlist = async () => {
    setNotice(null);
    try {
      await saveProduct(product._id, !isSaved);
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Unable to save this product." });
    }
  };

  // It stands beside the price. The owner can switch it off, or put own words before it.
  const savingsBlock = infoBlocks.above.find((block) => block.id === "discountBadge");
  const savingsText = savingsBlock && savingsLabel ? [savingsBlock.customLabel === "Save" ? "" : savingsBlock.customLabel, savingsLabel].filter(Boolean).join(" ") : "";
  const infoBlock = (block: (typeof infoBlocks.above)[number]) => (
    <ProductInfoBlockRenderer
      key={block.id}
      block={block}
      product={product}
      category={category}
      stockLabel={stockLabel}
      canBuy={canBuy}
      currentPrice={currentPrice}
      currency={currency}
      saleEnds={hasDiscount ? saleEndText(product.saleEndsAt, settings.timezone) : ""}
      hasDiscount={hasDiscount}
      originalPrice={originalPrice}
      sku={sku}
      savingsLabel={savingsText}
      wishlistLabel={wishlistLabel}
      isSaved={isSaved}
      onWishlist={() => void changeWishlist()}
    />
  );

  return (
    <div className="bg-page pb-28 md:pb-0">
      {openGuide === "size" && sizeOption ? (
        <SizeGuideDialog
          title={sizeGuideLabel}
          sizes={sizeOption.choices.filter((choice) => choice.enabled).map((choice) => choice.label)}
          selectedSize={sizeOption.choices.find((choice) => choice.id === selectedOptions[sizeOption.id])?.label ?? ""}
          chart={sizeChart}
          finder={sizeFinder}
          onChoose={(size) => {
            const choice = sizeOption.choices.find((item) => item.label === size);
            if (choice && !isChoiceUnavailable(product, productOptions, selectedOptions, sizeOption.id, choice.id)) choose(sizeOption.id, choice.id);
            else setNotice({ tone: "error", text: `Size ${size} is sold out at the moment.` });
            setOpenGuide(null);
          }}
          onClose={() => setOpenGuide(null)}
        />
      ) : null}
      {openGuide === "skin" ? <SkinTypeDialog goodFor={facts.points.find((point) => point.key === "skin-type")?.text.split(", ") ?? []} onClose={() => setOpenGuide(null)} /> : null}
      <ProductBreadcrumb productName={product.name} settings={settings} />

      <section className={`mx-auto grid max-w-[1400px] items-start gap-6 px-4 pb-10 pt-4 sm:px-6 md:grid-cols-2 md:gap-8 md:pt-6 ${productGridClass} lg:gap-12 lg:px-8 lg:pb-16 xl:gap-16`}>
        <ProductGallery
          activeImage={activeImage}
          images={images}
          productName={product.name}
          productId={product._id}
          saleLabel={product.saleLabel}
          savingsLabel={savingsLabel}
          isFeatured={Boolean(product.isFeatured)}
          strips={strips}
          imageFit={settings.productPageImageFit || "cover"}
          imageAspectRatio={settings.productPageImageAspectRatio || "portrait"}
          zoomMode={images[0] !== noPhotoImage ? settings.productPageZoomMode || "hover" : "disabled"}
          badgePosition={settings.productPageBadgePosition || "top_left"}
          onSelectImage={setActiveImage}
        />

        <aside className={`min-w-0 lg:self-start ${strips.all ? "lg:sticky lg:top-24" : ""}`}>
          <div>
            <div className="space-y-3">{infoBlocks.above.map(infoBlock)}</div>
            {showAttributes && facts.points.length ? (
              <div className="mt-5">
                <ProductPoints
                  points={facts.points}
                  helpers={{ "skin-type": <button type="button" aria-haspopup="dialog" onClick={() => setOpenGuide("skin")} className={`ml-3 ${optionHelpClass}`}>What is mine?</button> }}
                />
              </div>
            ) : null}

            {hasVariants ? (
              <div className="mt-7 space-y-6">
                {productOptions.map((option) => (
                  <ProductOptionSelector
                    key={option.id}
                    id={`product-option-${option.id}`}
                    option={option}
                    photoOf={choicePhotos(product, option)}
                    error={optionError.id === option.id ? optionError.text : ""}
                    selectedValue={selectedOptions[option.id] || ""}
                    onSelect={(value) => choose(option.id, value)}
                    isChoiceDisabled={(value) => isChoiceUnavailable(product, productOptions, selectedOptions, option.id, value)}
                    helper={option.key === "size" && (sizeChart || sizeFinder) ? (
                      <button type="button" aria-haspopup="dialog" onClick={() => setOpenGuide("size")} className={optionHelpClass}>
                        {sizeGuideLabel}
                      </button>
                    ) : option.key === "size" && sizeGuideUrl ? (
                      <Link to={sizeGuideUrl} className={optionHelpClass}>
                        {sizeGuideLabel}
                      </Link>
                    ) : option.supportUrl && option.supportLabel ? (
                      <Link to={option.supportUrl} className={optionHelpClass}>
                        {option.supportLabel}
                      </Link>
                    ) : null}
                    note={option.key === "size" ? facts.sizeNote : ""}
                  />
                ))}
              </div>
            ) : null}

            {offer?.label ? (
              <div id="product-own-text" className="mt-6">
                <PersonalTextField offer={offer} value={ownText} onChange={(text) => { setOwnText(text); setTextProblem(""); }} problem={textProblem} />
              </div>
            ) : null}

            {showVariantSummary && selectedOptionSnapshots.length ? (
              <VariantSummary
                label={variantSummaryLabel}
                selectedOptions={selectedOptionSnapshots}
                stockLabel={selectedVariant ? `${selectedVariant.stock} in stock` : ""}
              />
            ) : null}

            {lowStockLabel ? (
              <p className="mt-6 flex items-center gap-2 text-sm text-amber-800">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-600" />
                {lowStockLabel}
              </p>
            ) : null}

            <div ref={purchaseButtonsRef} className={`${lowStockLabel ? "mt-3" : "mt-7"} grid gap-2.5 ${purchaseButtonGridClass}`}>
              {/* One row, so a shopper reaches the button without scrolling past a row for the number alone. */}
              <div className="flex gap-2.5">
                {showQuantitySelector ? (
                  <div role="group" aria-label="Quantity" className={`flex ${purchaseButtonHeightClass} shrink-0 items-center overflow-hidden rounded-control border border-slate-300 bg-white`}>
                    <button type="button" aria-label="One less" disabled={!canBuy || quantity <= 1} onClick={() => setQuantity((value) => clampQuantity(value - 1))} className={quantityButtonClass}>−</button>
                    <span aria-live="polite" className="min-w-6 text-center text-sm font-medium tabular-nums text-slate-950">{quantity}</span>
                    <button type="button" aria-label="One more" disabled={!canBuy || quantity >= maxPurchasableQuantity} onClick={() => setQuantity((value) => clampQuantity(value + 1))} className={quantityButtonClass}>+</button>
                  </div>
                ) : null}
                <button
                  type="button"
                  disabled={!canBuy || isCartSaving}
                  onClick={() => void addToCart(cartFeedbackStyle === "redirect" ? "/cart" : undefined)}
                  className={`btn btn-primary min-w-0 flex-1 !px-4 ${purchaseButtonHeightClass}`}
                >
                  {cartButtonLabel}
                </button>
              </div>
              {showBuyNow ? (
                <button
                  type="button"
                  disabled={!canBuy || isCartSaving}
                  onClick={() => void addToCart("/checkout")}
                  className={`btn btn-outline ${purchaseButtonHeightClass}`}
                >
                  {buyNowLabel}
                </button>
              ) : null}
            </div>

            <BackInStock key={product._id} product={product} options={productOptions} selected={selectedOptions} />

            <div className="mt-3 flex flex-wrap items-center gap-x-6">
              {askOnWhatsapp ? (
                <a href={askOnWhatsapp} target="_blank" rel="noopener noreferrer" className="link-quiet">
                  <WhatsappIcon />
                  Ask on WhatsApp
                </a>
              ) : null}
              {infoBlocks.below.filter(({ id }) => linkBlocks.has(id)).map(infoBlock)}
              <ShareButton name={product.name} />
            </div>

            {notice ? <NoticeBox notice={notice} floating={cartFeedbackStyle === "toast"} signInUrl={`/account?next=/products/${product.slug}`} /> : null}

            <GoesWith title={kind.togetherTitle} products={(product.goesWith ?? []).filter((item): item is Product => typeof item === "object")} currency={currency} />

            {showTrustNotes && trustBlocks.length ? (
              <ProductTrustBlocks blocks={trustBlocks} layout={trustBlockLayout} />
            ) : null}

            <div className="mt-6 space-y-1.5 empty:hidden">{infoBlocks.below.filter(({ id }) => !linkBlocks.has(id)).map(infoBlock)}</div>
          </div>

          <ProductLongFormSections
            sections={infoSections}
            product={product}
            settings={settings}
            rates={rates}
            currency={currency}
            facts={facts}
            showAttributes={showAttributes}
            attributesTitle={attributesTitle}
            mobileAttributesMode={mobileAttributesMode}
            showAttributeGroups={showAttributeGroups}
            showShippingInfo={showShippingInfo}
            showCareInfo={showCareInfo}
          />
        </aside>
      </section>

      {facts.parts.map((part, index) => <ProductPartBand key={part.id} part={part} isSoft={index % 2 === 0} />)}
      <PhotoStory rows={product.photoStory ?? []} />
      {product.beforeAfter ? <BeforeAfter heading={{ title: "Before and after", description: product.beforeAfter.note }} {...product.beforeAfter} note="" beforeLabel="" afterLabel="" ratio={1} /> : null}

      <section id="reviews" aria-labelledby="reviews-title" className="border-t border-slate-200">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <h2 id="reviews-title" className="heading mb-6 text-2xl text-slate-950 sm:text-[1.75rem]">Customer reviews</h2>
          <ProductReviews key={product._id} productId={product._id} />
        </div>
      </section>

      {showRelatedProducts ? <Suspense key={product._id} fallback={null}><Await resolve={relatedProducts}>{(related: Product[]) => related.length ? <section className="border-t border-slate-200">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {ownWords(settings.productPageRelatedEyebrow) ? <p className="caps text-slate-500">{settings.productPageRelatedEyebrow}</p> : null}
              <h2 className="heading text-2xl text-slate-950 sm:text-[1.75rem]">{settings.productPageRelatedTitle || "You may also like"}</h2>
              {ownWords(settings.productPageRelatedDescription) ? <p className="mt-2 text-sm leading-6 text-slate-500">{settings.productPageRelatedDescription}</p> : null}
            </div>
            {settings.productPageRelatedShowViewAll !== false ? <Link to="/products" className="link-quiet w-fit font-medium underline">View all</Link> : null}
          </div>
          <div className={relatedLayout === "carousel" ? "mt-8 flex snap-x gap-4 overflow-x-auto pb-3" : `mt-8 grid ${relatedGridClass} gap-4 sm:gap-5`}>
            {related.map((item) => (
              <div key={item._id} className={relatedLayout === "carousel" ? "w-[72vw] max-w-[260px] shrink-0 snap-start sm:w-[240px] lg:w-[250px]" : "min-w-0"}>
                <ProductCard
                  product={item}
                  currency={currency}
                  compact
                  showSwatches={false}
                  showPrice={settings.productPageRelatedShowPrice !== false}
                  showWishlist={settings.productPageRelatedShowWishlist !== false}
                />
              </div>
            ))}
          </div>
        </div>
      </section> : null}</Await></Suspense> : null}

      <div className={`product-sticky-buy fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-page px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-[transform,opacity,visibility] md:hidden ${stickyBuyEnabled && showStickyBuy ? "translate-y-0 opacity-100" : "pointer-events-none invisible translate-y-full opacity-0"}`}>
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-slate-500">{product.name}</p>
            <p className="text-base font-semibold tabular-nums text-slate-950">{formatMoney(currentPrice, currency)}</p>
          </div>
          <button
            type="button"
            disabled={!canBuy || isCartSaving}
            onClick={() => void addToCart(cartFeedbackStyle === "redirect" ? "/cart" : undefined)}
            className="btn btn-primary !min-h-12 shrink-0"
          >
            {cartButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** These lead somewhere, so they stand together right below the buttons. The rest is plain information. */
const linkBlocks = new Set<ProductInfoBlockId>(["wishlist", "supportLink"]);

const optionHelpClass = "-my-3 inline-flex min-h-11 items-center text-sm text-slate-700 underline underline-offset-4 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

/** A colour is easier to choose from a photo of the product in it, if every colour has its own photo. */
const choicePhotos = (product: Product, option: NormalizedProductOption) => {
  if (option.type !== "color" && option.key !== "color") return undefined;
  const photos = new Map(option.choices.filter((choice) => choice.enabled !== false).map((choice) => [
    choice.id,
    product.variants?.find((variant) => variant.image && variant.optionValues.some((value) => value.optionId === option.id && value.valueId === choice.id))?.image ?? ""
  ]));
  const isComplete = photos.size > 1 && new Set(photos.values()).size === photos.size && !photos.has("") && ![...photos.values()].includes("");
  return isComplete ? photos : undefined;
};

function ProductInfoBlockRenderer({
  block,
  product,
  category,
  stockLabel,
  canBuy,
  currentPrice,
  currency,
  saleEnds,
  hasDiscount,
  originalPrice,
  sku,
  savingsLabel,
  wishlistLabel,
  isSaved,
  onWishlist
}: {
  block: Required<Pick<ProductInfoBlock, "id" | "enabled" | "order" | "customLabel">> & { settings?: Record<string, unknown> };
  product: Product;
  category: string;
  stockLabel: string;
  canBuy: boolean;
  currentPrice: number;
  currency: string;
  saleEnds: string;
  hasDiscount: boolean;
  originalPrice: number;
  sku: string;
  savingsLabel: string;
  wishlistLabel: string;
  isSaved: boolean;
  onWishlist: () => void;
}) {
  const definition = productInfoBlockDefinitionMap.get(block.id);
  const label = block.customLabel || definition?.defaultLabel || "";

  if (block.id === "productLabel" && label) {
    return <p className="caps text-slate-500">{label}</p>;
  }

  if (block.id === "title") {
    return (
      <div>
        <h1 className="heading text-[1.6rem] leading-[1.2] text-slate-950 lg:text-[1.9rem]">{product.name}</h1>
        <ProductRating productId={product._id} />
      </div>
    );
  }

  if (block.id === "shortDescription") {
    if (!product.shortDescription) return null;
    return <p className="max-w-xl text-[15px] leading-relaxed text-slate-600">{product.shortDescription}</p>;
  }

  if (block.id === "price") {
    return (
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className={`text-xl font-semibold tabular-nums lg:text-[1.4rem] ${hasDiscount ? "text-red-700" : "text-slate-950"}`}>{formatMoney(currentPrice, currency)}</p>
        {hasDiscount ? <p className="text-base tabular-nums text-slate-500 line-through">{formatMoney(originalPrice, currency)}</p> : null}
        {savingsLabel ? <p className="rounded-control bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{savingsLabel}</p> : null}
        {saleEnds ? <p className="w-full text-sm text-red-700">{saleEnds}</p> : null}
      </div>
    );
  }

  if (block.id === "category") {
    if (!category) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500">
        <span>{label}:</span>
        <Link to={typeof product.category !== "string" && product.category?.slug ? `/categories/${product.category.slug}` : "/products"} className="inline-block py-1 text-slate-800 underline-offset-4 transition-colors hover:text-slate-950 hover:underline">{category}</Link>
      </div>
    );
  }

  if (block.id === "sku") {
    if (!sku) return null;
    return <p className="text-sm text-slate-500">{label}: <span className="text-slate-800">{sku}</span></p>;
  }

  if (block.id === "tags") {
    if (!product.tags?.length) return null;
    return (
      <p className="text-sm text-slate-500">{label}: <span className="text-slate-800">{product.tags.join(", ")}</span></p>
    );
  }

  if (block.id === "stockStatus") {
    return <p className="text-sm text-slate-500">{label}: <span className={canBuy ? "text-emerald-700" : "text-red-700"}>{stockLabel}</span></p>;
  }

  if (block.id === "wishlist") {
    return (
      <button
        type="button"
        aria-pressed={isSaved}
        onClick={onWishlist}
        className="link-quiet"
      >
        <HeartIcon isFull={isSaved} />
        {label || wishlistLabel}
      </button>
    );
  }

  if (block.id === "supportLink") {
    return (
      <Link to={`/contact?product=${encodeURIComponent(product.name)}`} className="link-quiet">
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
      <section className="bg-page">
        <div className="mx-auto max-w-[1400px] px-4 pt-3 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center justify-between gap-4">
            <ol className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[13px] text-slate-500">
              <li><Link to="/" className="inline-block py-2 text-slate-500 transition hover:text-slate-950">Home</Link></li>
              <li><BreadcrumbArrow /></li>
              <li><Link to="/products" className="inline-block py-2 text-slate-500 transition hover:text-slate-950">Products</Link></li>
              <li><BreadcrumbArrow /></li>
              <li className="min-w-0"><span className="block max-w-[48vw] truncate text-slate-950 sm:max-w-[520px]" title={productName}>{productName}</span></li>
            </ol>
            <Link to="/products" className="hidden text-[13px] text-slate-500 underline-offset-4 transition hover:text-slate-950 hover:underline md:block">
              {backLabel}
            </Link>
          </nav>
        </div>
      </section>
    );
  }

  const crumb = "inline-block py-2 text-slate-600 underline-offset-4 transition-colors hover:text-slate-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";
  return (
    <section className={style === "boutique" ? "bg-soft" : "border-b border-slate-200 bg-page"}>
      <nav aria-label="Breadcrumb" className="mx-auto flex max-w-[1400px] items-center gap-2 px-4 py-1.5 text-[13px] sm:gap-4 sm:px-6 lg:px-8">
        <Link to="/products" aria-label={backLabel} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-800 transition-colors hover:bg-slate-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
          <BackArrowIcon />
        </Link>
        <ol className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
          <li><Link to="/" className={crumb}>Home</Link></li>
          <li><BreadcrumbArrow /></li>
          <li><Link to="/products" className={crumb}>Products</Link></li>
          <li><BreadcrumbArrow /></li>
          <li className="min-w-0"><span aria-current="page" className="block truncate text-slate-950" title={productName}>{productName}</span></li>
        </ol>
        <p className="ml-auto hidden shrink-0 text-slate-600 md:block">{productLabel}</p>
      </nav>
    </section>
  );
}

function BreadcrumbArrow() {
  return (
    <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center text-slate-400">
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

function HeartIcon({ isFull }: { isFull: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${isFull ? "text-red-600" : ""}`} fill={isFull ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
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

/** One small line: the shopper should reach the button, not read the same thing twice. */
function VariantSummary({ label, selectedOptions, stockLabel }: { label: string; selectedOptions: SelectedOptionSnapshot[]; stockLabel: string }) {
  return (
    <p role="status" className="mt-5 text-sm leading-6 text-slate-600">
      {label}: <span className="font-semibold text-slate-950">{selectedOptions.map((option) => option.valueLabel).join(", ")}</span>
      {stockLabel ? ` · ${stockLabel}` : ""}
    </p>
  );
}

function ProductLongFormSections({
  sections,
  product,
  settings,
  rates,
  currency,
  facts,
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
  rates: DeliveryRate[];
  currency: string;
  facts: ReturnType<typeof productParts<ProductAttributeValue>>;
  showAttributes: boolean;
  attributesTitle: string;
  mobileAttributesMode: "accordion" | "stacked";
  showAttributeGroups: boolean;
  showShippingInfo: boolean;
  showCareInfo: boolean;
}) {
  const renderSectionContent = (section: ProductPageInfoSection) => {
    if (section.id === "description") {
      const text = product.description || product.shortDescription || section.content;
      return text ? <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{text}</p> : null;
    }

    if (section.id === "sizeGuide") {
      if (settings.productPageShowSizeGuide === false || !normalizeProductOptions(product).some((option) => option.key === "size")) return null;
      const chart = productSizeChart(product);
      if (!chart && !section.content && !settings.productPageSizeGuideUrl) return null;
      return (
        <div className="space-y-3 text-sm leading-6 text-slate-600">
          {section.content ? <p className="whitespace-pre-line">{section.content}</p> : null}
          {chart ? <SizeTable chart={chart} /> : null}
          {!chart && settings.productPageSizeGuideUrl ? <Link to={settings.productPageSizeGuideUrl} className="font-medium text-slate-950 underline underline-offset-4">{settings.productPageSizeGuideLabel || "Open size guide"}</Link> : null}
        </div>
      );
    }

    if (section.id === "shipping") {
      if (!showShippingInfo) return null;
      const words = ownWords(section.content) || ownWords(settings.productPageShippingInfoText);
      if (!words && !rates.length) return null;
      return (
        <div className="space-y-3 text-sm leading-7 text-slate-600">
          {words ? <p className="whitespace-pre-line">{words}</p> : null}
          <DeliveryRates rates={rates} currency={currency} />
        </div>
      );
    }

    if (section.id === "returns") {
      const words = ownWords(section.content);
      const takesReturns = (settings.returnDays ?? 0) > 0;
      if (!words && !takesReturns && !settings.returnPolicyUrl) return null;
      return (
        <div className="space-y-3 text-sm leading-7 text-slate-600">
          {words ? <p className="whitespace-pre-line">{words}</p> : null}
          {takesReturns ? (
            <p>
              You can ask for a return or an exchange within {settings.returnDays} {settings.returnDays === 1 ? "day" : "days"} after delivery, on the page{" "}
              <Link to="/track-order" className="font-medium text-slate-950 underline underline-offset-4">Track your order</Link>.
            </p>
          ) : null}
          {settings.returnPolicyUrl ? <Link to={settings.returnPolicyUrl} className="font-medium text-slate-950 underline underline-offset-4">View return policy</Link> : null}
        </div>
      );
    }

    if (section.id === "care") {
      const words = ownWords(section.content) || ownWords(settings.productPageCareInfoText);
      if (!showCareInfo || (!facts.care.length && !words)) return null;
      return (
        <div className="space-y-3 text-sm leading-7 text-slate-600">
          {facts.care.length ? <ul className="list-disc space-y-1 pl-5 marker:text-slate-400">{facts.care.map((line) => <li key={line}>{line}</li>)}</ul> : null}
          {words ? <p className="whitespace-pre-line">{words}</p> : null}
        </div>
      );
    }

    if (section.id === "specifications" || section.id === "dynamicAttributes") {
      if (!showAttributes || !facts.table.length) return null;
      const displayMode = section.displayMode === "cards" || section.displayMode === "stacked" ? "stacked" : section.displayMode === "accordion" && mobileAttributesMode === "stacked" ? "stacked" : "table";
      return <ProductAttributesSection attributes={facts.table} displayMode={displayMode} showGroups={showAttributeGroups} />;
    }

    if (section.id === "faqs") {
      return section.content ? <p className="text-sm leading-7 text-slate-600">{section.content}</p> : null;
    }

    if (section.id === "reviews") {
      return section.content ? <p className="text-sm leading-7 text-slate-600">{section.content}</p> : null;
    }

    return null;
  };

  const renderableSections = sections
    // "All ingredients" and the like: right after the description, wherever that stands.
    .flatMap((section) => section.id === "description" ? [section, ...facts.texts.map((text) => ({ id: "text" as const, key: text.id, label: text.title, displayMode: section.displayMode, defaultOpen: false, content: text.text }))] : [section])
    .map((section) => ({
      ...section,
      key: "key" in section ? section.key : section.id,
      label:
        section.id === "shipping" ? section.label || ownWords(settings.productPageShippingInfoTitle) || "Delivery" :
        section.id === "care" ? section.label || settings.productPageCareInfoTitle || "Care instructions" :
        section.id === "specifications" || section.id === "dynamicAttributes" ? section.label || attributesTitle :
        section.label || "Product information",
      content: section.id === "text" ? <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{section.content}</p> : renderSectionContent(section)
    }))
    .filter((section) => section.content);

  if (!renderableSections.length) return null;

  const hasTabs = renderableSections.some((section) => section.displayMode === "tabs");
  const hasCards = renderableSections.some((section) => section.displayMode === "cards");

  if (hasTabs) {
    return (
      <div className="mt-6 rounded-box border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {renderableSections.map((section) => <span key={section.key} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">{section.label}</span>)}
        </div>
        <div className="mt-4 space-y-5">
          {renderableSections.map((section) => <section key={section.key}><h3 className="text-sm font-semibold text-slate-950">{section.label}</h3><div className="mt-2">{section.content}</div></section>)}
        </div>
      </div>
    );
  }

  if (hasCards) {
    return (
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {renderableSections.map((section) => (
          <section key={section.key} className="rounded-box border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-950">{section.label}</h3>
            <div className="mt-3">{section.content}</div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8 border-y border-slate-200">
      {renderableSections.map((section) => (
        <DetailAccordion key={section.key} title={section.label} open={section.defaultOpen}>
          {section.content}
        </DetailAccordion>
      ))}
    </div>
  );
}

function ProductAttributesSection({ attributes, displayMode, showGroups }: { attributes: NonNullable<Product["attributes"]>; displayMode: AttributeDisplayMode; showGroups: boolean }) {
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
          {showGroups ? <h3 className="caps text-slate-500">{group.label}</h3> : null}
          <dl className={displayMode === "stacked" ? "mt-3 grid gap-3 sm:grid-cols-2" : "mt-3 divide-y divide-slate-200 overflow-hidden rounded-box border border-slate-200"}>
            {group.attributes.map((attribute) => {
              const value = attributeText(attribute);
              if (!value) return null;
              return (
                <div key={attribute.id} className={displayMode === "stacked" ? "rounded-box border border-slate-200 bg-soft px-4 py-3" : "grid gap-1 bg-white px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4"}>
                  <dt className={displayMode === "stacked" ? "caps text-slate-500" : "text-sm font-medium text-slate-700"}>{attribute.label}</dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                    {attribute.type === "url" && typeof attribute.value === "string" ? (
                      <Link to={attribute.value} className="font-medium text-slate-950 underline underline-offset-4" target={attribute.value.startsWith("http") ? "_blank" : undefined} rel={attribute.value.startsWith("http") ? "noreferrer" : undefined}>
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

function NoticeBox({ notice, floating = false, signInUrl }: { notice: Notice; floating?: boolean; signInUrl: string }) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    error: "border-red-200 bg-red-50 text-red-700"
  };

  return (
    <div role="status" className={`${floating ? "fixed left-4 right-4 top-4 z-50 mx-auto max-w-md shadow-xl" : "mt-4"} rounded-box border px-4 py-3 text-sm font-medium ${styles[notice.tone]}`}>
      {notice.text} {notice.tone === "warning" ? <Link to={signInUrl} className="underline underline-offset-4">Sign in</Link> : null}{notice.tone === "success" && /cart|bag|basket/i.test(notice.text) ? <Link to="/cart" className="ml-1 font-semibold underline underline-offset-4">View bag</Link> : null}
    </div>
  );
}

function ProductTrustBlocks({ blocks, layout }: { blocks: ProductPageTrustBlock[]; layout: "compact" | "cards" | "inline" }) {
  const containerClass =
    layout === "inline"
      ? "mt-6 space-y-4 border-t border-slate-200 pt-5"
      : layout === "cards"
        ? "mt-6 grid gap-3 sm:grid-cols-2"
        : "mt-6 space-y-3.5 rounded-box bg-soft p-5";
  const itemClass = layout === "cards" ? "flex items-start gap-3 rounded-box border border-slate-200 p-4" : "flex items-start gap-3";

  return (
    <ul className={containerClass}>
      {blocks.map((block) => (
        <li key={block.id} className={itemClass}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            {trustIconPath(block.icon)}
          </svg>
          <div className="min-w-0">
            <p className="text-sm font-medium leading-5 text-slate-900">{block.title || "Store support"}</p>
            {block.text ? <p className="mt-0.5 text-[13px] leading-5 text-slate-600">{block.text}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function trustIconPath(icon: ProductPageTrustBlock["icon"]) {
  if (icon === "truck") return <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></>;
  if (icon === "refresh") return <><path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5" /><path d="M4 4v4.5h4.5" /></>;
  if (icon === "shield") return <><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.700 7-5.500 7-10V6Z" /><path d="m9 12 2 2 4-4" /></>;
  if (icon === "support") return <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><path d="M4 14h3v5H5a1 1 0 0 1-1-1ZM20 14h-3v5h2a1 1 0 0 0 1-1Z" /></>;
  if (icon === "payment") return <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 14.500h3" /></>;
  return <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>;
}

function DetailAccordion({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-slate-200 last:border-b-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center py-4 text-[15px] font-medium text-slate-950 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        <span className="flex w-full items-center justify-between gap-4">
          {title}
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-45" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </span>
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}
