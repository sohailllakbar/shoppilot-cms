import { listWords, t } from "./words";
import {
  buildSelectedOptionSnapshots,
  hasVariantMatrix,
  isPurchasable,
  resolveVariantForSelection,
  type NormalizedProductOption,
  type OptionedProduct
} from "./productOptions";

type PricedProduct = OptionedProduct & { price: number; discountPrice?: number | null; sku?: string };

/** "20% off", or nothing when the price is the usual one. */
export const savingsText = (price: number, discountPrice?: number | null) => {
  const percent = discountPrice != null && price > 0 ? Math.round(((price - discountPrice) / price) * 100) : 0;
  return percent > 0 ? t("{percent}% off", { percent }) : "";
};

/** What the product page says about price and stock, for the choices made so far. */
export const productView = (
  product: PricedProduct,
  options: NormalizedProductOption[],
  selected: Record<string, string>,
  settings: { productPageShowLowStockMessage?: boolean; productPageLowStockThreshold?: number }
) => {
  const chosen = buildSelectedOptionSnapshots(options, selected);
  const variant = resolveVariantForSelection(product, chosen);
  const canBuy = isPurchasable(product, options, selected);
  /** Stock is counted per size or colour and none is chosen yet, so there is no exact number to name. */
  const needsChoice = hasVariantMatrix(product) && !variant;

  // A size with its own price also has its own sale price. The product's sale price is not for it.
  const priced = variant?.price != null ? { price: variant.price, discountPrice: variant.discountPrice } : product;
  const hasDiscount = priced.discountPrice != null;
  const price = priced.discountPrice ?? priced.price;

  const stock = variant?.stock ?? product.stock;
  const lowStockFrom = settings.productPageShowLowStockMessage === false ? 0 : Math.max(0, settings.productPageLowStockThreshold ?? 5);

  return {
    chosen,
    variant,
    canBuy,
    needsChoice,
    price,
    originalPrice: priced.price,
    hasDiscount,
    savingsLabel: savingsText(priced.price, priced.discountPrice),
    sku: variant?.sku || product.sku || "",
    stock,
    stockLabel: !canBuy ? t("Sold out") : needsChoice ? t("In stock") : t("{stock} in stock", { stock }),
    lowStockLabel: canBuy && !needsChoice && stock > 0 && stock <= lowStockFrom ? t("Only {stock} left", { stock }) : ""
  };
};

export type AttributeValue = {
  type: string;
  value?: string | number | boolean | string[] | null;
  measurement?: { value: number; unit: string } | null;
  unit?: string;
  showOnStorefront?: boolean;
  order?: number;
};

/** A product detail, such as its fabric, in words. Empty when it was not filled in. */
export const attributeText = (attribute: AttributeValue): string => {
  if (attribute.type === "measurement") {
    if (!attribute.measurement || !Number.isFinite(attribute.measurement.value)) return "";
    return `${attribute.measurement.value} ${attribute.measurement.unit}`.trim();
  }
  if (Array.isArray(attribute.value)) return listWords(attribute.value.filter(Boolean).map((value) => t(value)));
  if (typeof attribute.value === "boolean") return attribute.value ? t("Yes") : t("No");
  if (typeof attribute.value === "number") return Number.isFinite(attribute.value) ? `${attribute.value}${attribute.unit ? ` ${attribute.unit}` : ""}` : "";
  if (typeof attribute.value === "string") return t(attribute.value.trim());
  return "";
};

export const visibleAttributes = <Attribute extends AttributeValue>(product: { attributes?: Attribute[] }): Attribute[] =>
  (product.attributes ?? [])
    .filter((attribute) => attribute.showOnStorefront !== false && attributeText(attribute))
    .sort((first, second) => (first.order ?? 0) - (second.order ?? 0));

/** "Specifications" and "Product attributes" hold the same details, so only the first is shown when both are on. */
export const shownSections = <Section extends { id: string; enabled?: boolean }>(sections: Section[]): Section[] => {
  const shown = sections.filter((section) => section.enabled !== false);
  return shown.some((section) => section.id === "specifications") ? shown.filter((section) => section.id !== "dynamicAttributes") : shown;
};

/**
 * Where the row of small photos goes. "Clean" has none on a computer, as long as a click still
 * opens the photos full screen. Otherwise nobody could see the second photo. "Grid" has none
 * either: a computer shows all photos below each other in two columns.
 */
export const galleryStrips = (
  settings: {
    productPageMediaLayout?: "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
    productPageShowThumbnails?: boolean;
    productPageMobileGalleryMode?: "thumbnails" | "swipe_only";
    productPageZoomMode?: "hover" | "click" | "disabled";
  },
  photoCount: number
) => {
  if (photoCount < 2) return { left: false, bottom: false, phone: false, all: false };
  const layout = settings.productPageShowThumbnails === false ? "clean" : settings.productPageMediaLayout ?? "thumbs_left";
  return {
    left: layout === "thumbs_left",
    bottom: layout === "thumbs_bottom" || (layout === "clean" && settings.productPageZoomMode === "disabled"),
    phone: settings.productPageMobileGalleryMode !== "swipe_only",
    all: layout === "grid"
  };
};

const blocksAboveChoices = new Set(["productLabel", "title", "shortDescription", "price", "discountBadge"]);

/**
 * What stands above the sizes and the buttons, and what stands below them. On a phone a shopper
 * should reach the sizes right after the price, not after the category, the SKU and the tags.
 */
export const splitInfoBlocks = <Block extends { id: string; customLabel?: string }>(blocks: Block[]) => {
  // The standard words above the name tell a shopper nothing. The owner's own words do.
  const useful = blocks.filter((block) => block.id !== "productLabel" || !["", "product detail"].includes((block.customLabel ?? "").trim().toLowerCase()));
  return {
    above: useful.filter((block) => blocksAboveChoices.has(block.id)),
    below: useful.filter((block) => !blocksAboveChoices.has(block.id))
  };
};
