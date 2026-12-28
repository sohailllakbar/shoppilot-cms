import { describe, expect, it } from "vitest";
import { describePage, pageInLanguage, sitemapXml, type SeoPage } from "../../../storefront/server/html.js";
import { languageLinks, readPageLanguage } from "../../../storefront/src/lib/language.js";
import { plainText } from "./seo.service.js";

const indexHtml = '<!doctype html><html lang="en"><head><title>Store</title></head><body><div id="root"></div></body></html>';
const page: SeoPage = {
  found: true,
  storeName: "Demo",
  language: "ur",
  title: "Lawn Suit | Demo",
  description: "Soft lawn",
  image: "/suit.jpg",
  noindex: false,
  product: { name: "Lawn Suit", sku: "L-1", images: ["/suit.jpg"], price: 4590, currency: "PKR", inStock: true, rating: { average: 4.5, count: 2 } }
};
const describeIt = (change: Partial<SeoPage> = {}) => describePage(indexHtml, { ...page, ...change }, "https://demo.pk", "/products/lawn-suit");
const readData = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]!);

describe("describing a page to search engines and link previews", () => {
  it("adds the name, photo, address and price", () => {
    const html = describeIt();
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<meta property="og:image" content="https://demo.pk/suit.jpg" />');
    expect(html).toContain('<link rel="canonical" href="https://demo.pk/products/lawn-suit" />');
    expect(readData(html).offers).toMatchObject({ price: 4590, priceCurrency: "PKR", availability: "https://schema.org/InStock" });
    expect(readData(html).aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2 });
  });

  it("tells who wrote an article, and when", () => {
    const article = { name: "How to wash lawn </script>", photo: "/lawn.jpg", author: "Sana", publishedAt: "2026-12-27T19:00:00.000Z", updatedAt: "2026-12-20T19:00:00.000Z" };
    const html = describeIt({ product: null, article });
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(readData(html)).toMatchObject({ "@type": "BlogPosting", headline: article.name, image: ["https://demo.pk/lawn.jpg"], author: { "@type": "Person", name: "Sana" }, publisher: { name: "Demo" }, datePublished: article.publishedAt, dateModified: article.publishedAt });
    expect(readData(describeIt({ product: null, article: { ...article, photo: "", author: "" } }))).toMatchObject({ author: { "@type": "Organization", name: "Demo" } });
    expect(describeIt({ product: null, article, noindex: true })).not.toContain("ld+json");
  });

  it("never lets a product name change the page", () => {
    const name = `</script><script>alert(1)</script> "$&" $'`;
    const html = describeIt({ title: name, description: name, product: { ...page.product!, name } });
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("$&amp;");
    expect(readData(html).name).toBe(name);
    expect(html).toContain('<div id="root"></div>');
  });

  it("does not invent a rating, and keeps private pages out of search results", () => {
    expect(readData(describeIt({ product: { ...page.product!, rating: null } }))).not.toHaveProperty("aggregateRating");
    const hidden = describeIt({ noindex: true });
    expect(hidden).toContain('content="noindex, nofollow"');
    expect(hidden).not.toContain("ld+json");
  });

  it("ignores a photo that is not usable", () => expect(describeIt({ image: "javascript:alert(1)" })).not.toContain("og:image"));

  it("says which language a page is in, and turns it around", () => {
    const at = (path: string, settings: { language?: string; secondLanguage?: string }) => {
      const language = readPageLanguage(path, settings);
      return /<html[^>]*>/.exec(pageInLanguage(indexHtml, language, settings.language, language.code !== "en"))![0];
    };
    expect(at("/ur/products", { language: "en", secondLanguage: "ur" })).toBe('<html lang="ur" dir="rtl">');
    expect(at("/products", { language: "en", secondLanguage: "ur" })).toBe('<html lang="en">');
    expect(at("/products", { language: "ar", secondLanguage: "en" })).toBe('<html lang="ar" dir="rtl">');
    expect(at("/en/products", { language: "ar", secondLanguage: "en" })).toBe('<html lang="en">');
    // A shop in French has no list of words, but its texts are French.
    expect(at("/", { language: "fr" })).toBe('<html lang="fr">');
    expect(at("/", { language: '"><script>' })).toBe('<html lang="en">');
    // A name in the address that the shop does not have is a page like any other.
    expect(at("/ar/products", { language: "en", secondLanguage: "ur" })).toBe('<html lang="en">');
  });

  it("names the same page in the other language", () => {
    const languages = languageLinks("https://demo.pk", "/products/lawn-suit", readPageLanguage("/ur/products/lawn-suit", { language: "en", secondLanguage: "ur" }));
    const html = describePage(indexHtml, page, "https://demo.pk", "/ur/products/lawn-suit", null, languages);
    expect(html).toContain('<link rel="canonical" href="https://demo.pk/ur/products/lawn-suit" />');
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://demo.pk/products/lawn-suit" />');
    expect(html).toContain('<link rel="alternate" hreflang="ur" href="https://demo.pk/ur/products/lawn-suit" />');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://demo.pk/products/lawn-suit" />');
    const sitemap = sitemapXml([{ path: "/", updatedAt: null }], "https://demo.pk", readPageLanguage("/", { language: "en", secondLanguage: "ur" }));
    expect(sitemap).toContain("<loc>https://demo.pk/ur</loc>");
    expect(sitemap.match(/hreflang="ur"/g)).toHaveLength(2);
  });

  it("writes a valid sitemap", () => {
    const xml = sitemapXml([{ path: "/products/a&b", updatedAt: "2026-12-24T10:00:00.000Z" }, { path: "/", updatedAt: null }], "https://demo.pk");
    expect(xml).toContain("<loc>https://demo.pk/products/a&amp;b</loc><lastmod>2026-12-24</lastmod>");
    expect(xml).toContain("<loc>https://demo.pk/</loc></url>");
  });

  it("shortens descriptions at a whole word, without HTML", () => {
    expect(plainText("<p>Soft&nbsp;lawn</p>\n<b>suit</b>")).toBe("Soft lawn suit");
    expect(plainText("one two three", 9)).toBe("one two…");
  });
});
