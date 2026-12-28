import { ownWords, productPromises, standardPromises, type ProductPromise, type PromiseId } from "@shoppilot/shared";
import type { StoreSettings } from "../../../settings/types";

export type Template = "balanced" | "editorial" | "compact";
export type BreadcrumbStyle = "minimal" | "boutique" | "editorial";
export type MediaLayout = "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
export type ImageFit = "cover" | "contain";
export type ImageAspectRatio = "portrait" | "square" | "landscape" | "natural";
export type ZoomMode = "hover" | "click" | "disabled";
export type BadgePosition = "top_left" | "top_right" | "bottom_left" | "bottom_right";
export type MobileGalleryMode = "thumbnails" | "swipe_only";
export type MobileAttributesMode = "accordion" | "stacked";
export type InfoSectionDisplayMode = "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
export type ProductPageInfoSectionId = "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";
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

export type ProductInfoBlockDefinition = {
  id: ProductInfoBlockId;
  title: string;
  description?: string;
  defaultLabel: string;
  /** What the owner's own words are for. Without it, there are none to write. */
  words?: string;
  required?: boolean;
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
  productPageTrustBlocks: ProductPromise[];
  productPageShowAttributes: boolean;
  productPageAttributesTitle: string;
  productPageShowAttributeGroups: boolean;
  productPageShowVariantSummary: boolean;
  productPageVariantSummaryLabel: string;
  productPageMobileAttributesMode: MobileAttributesMode;
  productPageInfoBlocks: ProductInfoBlock[];
  productPageInfoSections: ProductPageInfoSection[];
};

/** Every list of defaults here matches what the API gives a new store (settings.service.ts). A test checks it. */
export const productInfoBlockDefinitions: ProductInfoBlockDefinition[] = [
  { id: "productLabel", title: "A small line above the name", description: "Your own words, such as Made by hand.", defaultLabel: "Product detail", words: "The line" },
  { id: "title", title: "Name", defaultLabel: "Product title", required: true },
  { id: "shortDescription", title: "Short text", defaultLabel: "Short description" },
  { id: "price", title: "Price", defaultLabel: "Price", required: true },
  { id: "discountBadge", title: "How much people save", description: "Beside the price, when it is on sale.", defaultLabel: "Save" },
  { id: "category", title: "Category", defaultLabel: "Category", words: "The word in front" },
  { id: "stockStatus", title: "In stock or sold out", defaultLabel: "Availability", words: "The word in front" },
  { id: "wishlist", title: "Save it for later", description: "A heart that puts it on the wishlist.", defaultLabel: "Wishlist", words: "The words" },
  { id: "sku", title: "Product number (SKU)", defaultLabel: "SKU", words: "The word in front" },
  { id: "tags", title: "Tags", defaultLabel: "Tags", words: "The word in front" },
  { id: "supportLink", title: "Ask a question", description: "Leads to your contact page.", defaultLabel: "Ask about this product", words: "The words" }
];

export const defaultProductInfoBlocks = productInfoBlockDefinitions.map((block, index) => ({
  id: block.id,
  enabled: block.id !== "productLabel",
  order: index,
  customLabel: block.id === "productLabel" ? "" : block.defaultLabel,
  settings: {}
}));

type InfoSectionDefinition = { id: ProductPageInfoSectionId; label: string; description: string; displayMode: InfoSectionDisplayMode; /** The place of the owner's own text. */ text?: string };

export const infoSectionDefinitions: InfoSectionDefinition[] = [
  { id: "description", label: "Description", description: "The long text of the product.", displayMode: "accordion" },
  { id: "sizeGuide", label: "Size guide", description: "The size chart of its category.", displayMode: "accordion", text: "It stands above the chart." },
  { id: "shipping", label: "Shipping", description: "Your real delivery prices, by themselves.", displayMode: "accordion", text: "It stands above your prices." },
  { id: "returns", label: "Returns & exchange", description: "Your return days, from Settings.", displayMode: "accordion", text: "It stands above your return days." },
  { id: "care", label: "Care instructions", description: "How to wash or keep it.", displayMode: "accordion", text: "It stands below what the product says itself." },
  { id: "specifications", label: "Specifications", description: "What you answered for the product.", displayMode: "spec_table" },
  { id: "faqs", label: "FAQs", description: "A part of your own. Every product shows it.", displayMode: "accordion", text: "Without it, this part does not show." },
  { id: "reviews", label: "Reviews", description: "", displayMode: "stacked" },
  { id: "dynamicAttributes", label: "Product attributes", description: "", displayMode: "spec_table" }
];

/** Reviews have a part of their own on the page, and the last one only says the same as Specifications. */
export const sectionsNobodyNeeds = new Set<ProductPageInfoSectionId>(["reviews", "dynamicAttributes"]);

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
export const automaticTexts: Partial<Record<PromiseId, string>> = {
  delivery: "Your real delivery prices",
  returns: "Your return days",
  payment: "The ways people can pay you"
};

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
  productPageTrustBlocks: standardPromises,
  productPageShowAttributes: true,
  productPageAttributesTitle: "Specifications",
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

/** A sentence that we once wrote for every store is not the owner's own. */
const ownWordsOnly = ["productPageRelatedEyebrow", "productPageRelatedDescription", "productPageCareInfoText", "productPageShippingInfoTitle", "productPageShippingInfoText"] as const;

export const toForm = (settings: StoreSettings | null): ProductPageForm => {
  const saved = (settings ?? {}) as unknown as Partial<Record<string, unknown>>;
  const form = Object.fromEntries(Object.entries(defaultForm).map(([name, standard]) => [name, saved[name] ?? standard])) as ProductPageForm;
  for (const name of ownWordsOnly) form[name] = ownWords(settings?.[name]);
  return {
    ...form,
    productPageTrustBlocks: productPromises(settings?.productPageTrustBlocks, settings ?? defaultForm),
    productPageInfoBlocks: normalizeProductInfoBlocks(settings?.productPageInfoBlocks, settings ?? defaultForm),
    productPageInfoSections: normalizeInfoSections(settings?.productPageInfoSections as ProductPageInfoSection[] | undefined)
  };
};

/** Only what is different now. Another page may have changed the other settings in the meantime. */
export const changesIn = (form: ProductPageForm, settings: StoreSettings | null): Partial<ProductPageForm> => {
  const saved = toForm(settings);
  return Object.fromEntries((Object.keys(form) as Array<keyof ProductPageForm>).filter((name) => JSON.stringify(form[name]) !== JSON.stringify(saved[name])).map((name) => [name, form[name]]));
};

export type ReadingStyle = "tap" | "open" | "cards";

/** One choice for all sections: the store draws them all alike as soon as one of them asks for it. */
export const readingStyle = (sections: ProductPageInfoSection[]): ReadingStyle => {
  const shown = sections.filter((section) => section.enabled);
  return shown.some((section) => section.displayMode === "tabs") ? "open" : shown.some((section) => section.displayMode === "cards") ? "cards" : "tap";
};

export const withReadingStyle = (sections: ProductPageInfoSection[], style: ReadingStyle): ProductPageInfoSection[] =>
  sections.map((section) => {
    if (style !== "tap") return { ...section, displayMode: style === "open" ? "tabs" : "cards" };
    const standard = infoSectionDefinitions.find(({ id }) => id === section.id)?.displayMode ?? "accordion";
    return section.displayMode === "tabs" || section.displayMode === "cards" ? { ...section, displayMode: standard } : section;
  });
