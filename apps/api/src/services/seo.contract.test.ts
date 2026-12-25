import { describe, expect, it } from "vitest";
import { describePage, sitemapXml, type SeoPage } from "../../../storefront/server/html.js";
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
    expect(html).toContain('<html lang="ur"');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<meta property="og:image" content="https://demo.pk/suit.jpg" />');
    expect(html).toContain('<link rel="canonical" href="https://demo.pk/products/lawn-suit" />');
    expect(readData(html).offers).toMatchObject({ price: 4590, priceCurrency: "PKR", availability: "https://schema.org/InStock" });
    expect(readData(html).aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2 });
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

  it("ignores a photo or language that is not usable", () => {
    const html = describeIt({ image: "javascript:alert(1)", language: '"><script>' });
    expect(html).not.toContain("og:image");
    expect(html).toContain('<html lang="en"');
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
