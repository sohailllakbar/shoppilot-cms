import { attributeText, buildSelectedOptionSnapshots, hasVariantMatrix, normalizeProductOptions, optimizeImageUrl, productView, resolveVariantForSelection, savingsText, selectionOfVariant, storeType, type OptionedProduct } from "@shoppilot/shared";
import { createHash } from "node:crypto";
import { absolute, escapeHtml } from "./html";

/** The answer of GET /api/seo/product-feed. */
export type ProductFeed = {
  storeName: string;
  storeType?: string;
  currency: string;
  /** False while the store takes no orders. */
  isOpen: boolean;
  products: Array<
    OptionedProduct & {
      _id: string;
      name: string;
      slug: string;
      description: string;
      category: string;
      images: string[];
      price: number;
      discountPrice?: number | null;
      saleEndsAt?: string | null;
      sku?: string;
      attributes?: Array<{ key: string; label: string; type: string; value?: string | number | boolean | string[] | null; showOnStorefront?: boolean }>;
    }
  >;
};
type FeedProduct = ProductFeed["products"][number];

/** Both read the same kind of file, but not the same words in it. */
export type FeedReader = "google" | "meta";

const stockWords: Record<FeedReader, [string, string]> = { google: ["in_stock", "out_of_stock"], meta: ["in stock", "out of stock"] };

// Not allowed in XML at all, not even escaped. People paste them in from other programs.
// eslint-disable-next-line no-control-regex
const xmlText = (value: string) => escapeHtml(value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, ""));

/** At most 50 characters are allowed, and the size's own id can be longer. */
const variantItemId = (productId: string, variantId: string) => `${productId}-${createHash("sha1").update(variantId).digest("hex").slice(0, 12)}`;

/** Both want JPEG or PNG in a good size. */
const photo = (url: string, origin: string) => absolute(optimizeImageUrl(url, 1200).replace(/\/f_auto,/, "/f_jpg,").replace(/([?&])auto=format/, "$1fm=jpg"), origin);

const detail = (product: FeedProduct, name: RegExp) => {
  const found = product.attributes?.find((attribute) => attribute.showOnStorefront !== false && (name.test(attribute.key) || name.test(attribute.label)));
  return found ? attributeText(found) : "";
};

const genderOf = (text: string) =>
  /unisex|\bmen\b.*\bwomen\b|\bwomen\b.*\bmen\b/i.test(text) ? "unisex" : /\b(wom[ea]n|female|lad(y|ies)|girls?)('?s)?\b/i.test(text) ? "female" : /\b(m[ea]n|male|gents?|gentlem[ea]n|boys?)('?s)?\b/i.test(text) ? "male" : "";

const day = 24 * 60 * 60 * 1000;

/** One item for each thing a shopper can really buy: every size and colour, or the product itself. */
export const feedItems = (feed: ProductFeed, reader: FeedReader, origin: string, now = new Date()): Array<Array<[string, string]>> =>
  feed.products.flatMap((product) => {
    const options = normalizeProductOptions(product);
    const photos = product.images.map((image) => photo(image, origin)).filter(Boolean);
    const brand = detail(product, /^brand$/i) || feed.storeName;
    const gender = genderOf(detail(product, /^(gender|for|for whom)$/i));
    const price = (value: number) => `${value.toFixed(2)} ${feed.currency}`;

    const describe = (selected: Record<string, string>, variantId?: string): Array<[string, string]> => {
      const view = productView(product, options, selected, {});
      const chosen = buildSelectedOptionSnapshots(options, selected);
      const valueOf = (name: RegExp, type?: string) => chosen.find((item) => options.some((option) => option.id === item.optionId && (option.type === type || name.test(option.key) || name.test(option.name))))?.valueLabel ?? "";
      const variantPhoto = view.variant?.image ? photo(view.variant.image, origin) : "";
      const [main = "", ...others] = [...new Set([variantPhoto, ...photos].filter(Boolean))];
      // Both companies refuse a product without a photo or a price.
      if (!main || !(view.originalPrice > 0)) return [];
      const [inStock, soldOut] = stockWords[reader];
      const isCheaper = view.hasDiscount && savingsText(view.originalPrice, view.price) !== "";
      const ends = product.saleEndsAt ? new Date(product.saleEndsAt) : null;
      const title = [product.name, chosen.map((item) => item.valueLabel).join(", ")].filter(Boolean).join(" - ");

      const fields: Array<[string, string]> = [
        ["g:id", variantId ? variantItemId(product._id, variantId) : product._id],
        // The store reports the product to Meta by this id, also when it has no sizes.
        ["g:item_group_id", variantId || reader === "meta" ? product._id : ""],
        ["g:title", title.slice(0, 150)],
        ["g:description", product.description || product.name],
        ["g:link", `${origin}/products/${encodeURIComponent(product.slug)}${variantId ? `?variant=${encodeURIComponent(variantId)}` : ""}`],
        ["g:image_link", main],
        ...others.slice(0, 10).map((image): [string, string] => ["g:additional_image_link", image]),
        ["g:availability", feed.isOpen && view.canBuy ? inStock : soldOut],
        ["g:price", price(isCheaper ? view.originalPrice : view.price)],
        ["g:sale_price", isCheaper ? price(view.price) : ""],
        // So the low price also ends there when the sale ends, even if they read this list a day later.
        ["g:sale_price_effective_date", isCheaper && ends && ends > now ? `${new Date(now.getTime() - day).toISOString().slice(0, 16)}Z/${ends.toISOString().slice(0, 16)}Z` : ""],
        ["g:condition", "new"],
        ["g:brand", brand.slice(0, 70)],
        ["g:identifier_exists", reader === "google" ? "no" : ""],
        ["g:google_product_category", reader === "meta" ? storeType(feed.storeType).adsCategory : ""],
        ["g:product_type", product.category],
        ["g:color", valueOf(/\b(colou?r|metal|shade)\b/i, "color").slice(0, 100)],
        ["g:size", valueOf(/\bsize\b/i).slice(0, 100)],
        ["g:gender", gender]
      ];
      return fields.filter(([, value]) => value !== "");
    };

    if (!hasVariantMatrix(product)) {
      // With several sizes and no count for each, there is no single size to name.
      const only = Object.fromEntries(options.flatMap((option) => (option.choices.filter((choice) => choice.enabled).length === 1 ? [[option.id, option.choices.find((choice) => choice.enabled)!.id]] : [])));
      return [describe(only)];
    }
    return (product.variants ?? []).flatMap((variant) => {
      const selected = selectionOfVariant(product, options, variant.id);
      // What a shopper cannot choose in the store must not be in an ad.
      return resolveVariantForSelection(product, buildSelectedOptionSnapshots(options, selected))?.id === variant.id ? [describe(selected, variant.id)] : [];
    });
  }).filter((item) => item.length > 0);

export const productFeedXml = (feed: ProductFeed, reader: FeedReader, origin: string, now = new Date()) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "<channel>",
    `<title>${xmlText(feed.storeName)}</title>`,
    `<link>${xmlText(origin)}</link>`,
    `<description>${xmlText(`All products of ${feed.storeName}`)}</description>`,
    ...feedItems(feed, reader, origin, now).map((item) => ["<item>", ...item.map(([name, value]) => `<${name}>${xmlText(value)}</${name}>`), "</item>"].join("\n")),
    "</channel>",
    "</rss>",
    ""
  ].join("\n");
