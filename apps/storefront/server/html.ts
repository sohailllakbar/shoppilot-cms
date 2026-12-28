import { responsiveImage } from "@shoppilot/shared";
import { htmlLanguage, languageLinks, type PageLanguage } from "../src/lib/language";

/** The answer of GET /api/seo/page. */
export type SeoPage = {
  found: boolean;
  /** A short address such as /sale leads to this page. Not there when the API is an older version. */
  movedTo?: string;
  movedForGood?: boolean;
  storeName: string;
  language: string;
  title: string;
  /** The title without the name of the shop. Not there when the API is an older version. */
  titleStart?: string;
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
  /** An article of the journal. Not there when the API is an older version. */
  article?: null | { name: string; photo: string; author: string; publishedAt: string; updatedAt: string };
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

const articleData = (article: NonNullable<SeoPage["article"]>, page: SeoPage, origin: string, url: string) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: article.name,
  ...(page.description ? { description: page.description } : {}),
  ...(article.photo ? { image: [absolute(article.photo, origin)] } : {}),
  datePublished: article.publishedAt,
  dateModified: article.updatedAt > article.publishedAt ? article.updatedAt : article.publishedAt,
  author: article.author ? { "@type": "Person", name: article.author } : { "@type": "Organization", name: page.storeName, url: origin },
  publisher: { "@type": "Organization", name: page.storeName },
  mainEntityOfPage: url
});

/**
 * Puts a page's title, description and photo into the empty index.html, for search engines and the
 * link previews of WhatsApp and Facebook, which do not run the app. The app then updates the very
 * same tags as the shopper moves around (see src/lib/useDocumentMeta.ts).
 */
export const describePage = (indexHtml: string, page: SeoPage, origin: string, path: string, variantId?: string | null, languages: Array<{ language: string; href: string }> = []) => {
  const url = `${origin}${path}`;
  const image = page.image ? absolute(responsiveImage(page.image, [previewImageWidth], previewImageWidth).src, origin) : "";
  const meta = (kind: "name" | "property", key: string, value: string) => (value ? `<meta ${kind}="${key}" content="${escapeHtml(value)}" />` : "");
  // "<" is escaped so that a name can never close the script.
  const data = (content: object) => `<script type="application/ld+json">${JSON.stringify(content).replace(/</g, "\\u003c")}</script>`;
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    meta("name", "description", page.description),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:site_name", page.storeName),
    meta("property", "og:type", page.article ? "article" : "website"),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    meta("name", "twitter:card", image ? "summary_large_image" : "summary"),
    page.noindex ? meta("name", "robots", "noindex, nofollow") : "",
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    ...(page.noindex || !page.found ? [] : languages.map(({ language, href }) => `<link rel="alternate" hreflang="${language}" href="${escapeHtml(href)}" />`)),
    page.product && !page.noindex ? data(productData(page.product, page, origin, url, page.product.variants?.find((variant) => variant.id === variantId))) : "",
    page.article && !page.noindex ? data(articleData(page.article, page, origin, url)) : ""
  ].filter(Boolean);

  // Functions, because "$&" in a product name would mean something in a replacement string.
  return indexHtml.replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "));
};

/** Browsers read a page aloud, break its lines and turn it around by this. `first` is what the owner chose as the first language. */
export const pageInLanguage = (html: string, language: Pick<PageLanguage, "code" | "prefix">, first = "", isRtl = false) =>
  html.replace(/<html lang="[^"]*"/, () => `<html lang="${htmlLanguage(language, first)}"${isRtl ? ' dir="rtl"' : ""}`);

/** With a second language each page is listed at both addresses, and each names the other. */
export const sitemapXml = (entries: Array<{ path: string; updatedAt: string | null }>, origin: string, language?: PageLanguage) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${language?.other ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>`,
    ...entries.flatMap(({ path, updatedAt }) => {
      const links = language ? languageLinks(origin, path, language) : [];
      const inOther = links.map((link) => `<xhtml:link rel="alternate" hreflang="${link.language}" href="${escapeHtml(link.href)}" />`).join("");
      const addresses = links.length ? links.filter((link) => link.language !== "x-default").map((link) => link.href) : [origin + path];
      return addresses.map((address) => `  <url><loc>${escapeHtml(address)}</loc>${updatedAt ? `<lastmod>${updatedAt.slice(0, 10)}</lastmod>` : ""}${inOther}</url>`);
    }),
    "</urlset>",
    ""
  ].join("\n");

/** For a name that leads to this server and belongs to no shop. It asks for nothing else, so it always opens. */
export const noShopPage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>No shop here</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #faf9f7; color: #1c1917; font: 16px/1.6 system-ui, sans-serif; }
      main { max-width: 30rem; padding: 2rem 1.5rem; text-align: center; }
      h1 { margin: 0 0 0.75rem; font-size: 1.75rem; line-height: 1.2; }
      p { margin: 0 0 0.75rem; color: #57534e; }
    </style>
  </head>
  <body>
    <main>
      <h1>There is no shop at this address</h1>
      <p>Please check how the address is written.</p>
      <p>Is it yours? Open your admin, then Settings, then Web address, and press “Look now”.</p>
    </main>
  </body>
</html>
`;
