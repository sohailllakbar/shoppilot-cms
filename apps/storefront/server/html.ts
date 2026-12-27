import { responsiveImage } from "@shoppilot/shared";

/** The answer of GET /api/seo/page. */
export type SeoPage = {
  found: boolean;
  /** A short address such as /sale leads to this page. Not there when the API is an older version. */
  movedTo?: string;
  storeName: string;
  language: string;
  title: string;
  description: string;
  image: string;
  noindex: boolean;
  product: null | {
    name: string;
    sku: string;
    images: string[];
    price: number;
    currency: string;
    inStock: boolean;
    rating: null | { average: number; count: number };
    /** Every size and colour. Not there when the API is an older version. */
    variants?: Array<{ id: string; price: number; inStock: boolean }>;
  };
};

export const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const absolute = (url: string, origin: string) => {
  try {
    const resolved = new URL(url, origin);
    return /^https?:$/.test(resolved.protocol) ? resolved.toString() : "";
  } catch {
    return "";
  }
};

// WhatsApp leaves the photo out of a preview when the file is too heavy.
const previewImageWidth = 800;

const productData = (product: NonNullable<SeoPage["product"]>, page: SeoPage, origin: string, url: string, variant?: { id: string; price: number; inStock: boolean }) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: product.name,
  ...(page.description ? { description: page.description } : {}),
  ...(product.sku ? { sku: product.sku } : {}),
  image: product.images.map((image) => absolute(image, origin)).filter(Boolean),
  offers: { "@type": "Offer", url: variant ? `${url}?variant=${encodeURIComponent(variant.id)}` : url, price: (variant ?? product).price, priceCurrency: product.currency, availability: `https://schema.org/${(variant ?? product).inStock ? "InStock" : "OutOfStock"}` },
  ...(product.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count } } : {})
});

/**
 * Puts a page's title, description and photo into the empty index.html, for search engines and the
 * link previews of WhatsApp and Facebook, which do not run the app. The app then updates the very
 * same tags as the shopper moves around (see src/lib/useDocumentMeta.ts).
 */
export const describePage = (indexHtml: string, page: SeoPage, origin: string, path: string, variantId?: string | null) => {
  const url = `${origin}${path}`;
  const image = page.image ? absolute(responsiveImage(page.image, [previewImageWidth], previewImageWidth).src, origin) : "";
  const meta = (kind: "name" | "property", key: string, value: string) => (value ? `<meta ${kind}="${key}" content="${escapeHtml(value)}" />` : "");
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    meta("name", "description", page.description),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:site_name", page.storeName),
    meta("property", "og:type", "website"),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    meta("name", "twitter:card", image ? "summary_large_image" : "summary"),
    page.noindex ? meta("name", "robots", "noindex, nofollow") : "",
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    // "<" is escaped so that a product name can never close the script.
    page.product && !page.noindex ? `<script type="application/ld+json">${JSON.stringify(productData(page.product, page, origin, url, page.product.variants?.find((variant) => variant.id === variantId))).replace(/</g, "\\u003c")}</script>` : ""
  ].filter(Boolean);
  const language = /^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(page.language) ? page.language : "en";

  // Functions, because "$&" in a product name would mean something in a replacement string.
  return indexHtml.replace(/<html lang="[^"]*"/, () => `<html lang="${language}"`).replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "));
};

export const sitemapXml = (entries: Array<{ path: string; updatedAt: string | null }>, origin: string) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(({ path, updatedAt }) => `  <url><loc>${escapeHtml(origin + path)}</loc>${updatedAt ? `<lastmod>${updatedAt.slice(0, 10)}</lastmod>` : ""}</url>`),
    "</urlset>",
    ""
  ].join("\n");
