import { describe, expect, it } from "vitest";
import { normalizeProductOptions, productView, selectionOfVariant } from "../../../../packages/shared/src";
import { describePage, type SeoPage } from "../../../storefront/server/html.js";
import { feedItems, productFeedXml, type FeedReader, type ProductFeed } from "../../../storefront/server/productFeed.js";

const now = new Date("2026-12-26T10:00:00Z");
const option = (id: string, name: string, type: "button" | "color", labels: string[]) => ({ id, name, key: id, type, choices: labels.map((label) => ({ id: label.toLowerCase(), label, value: label.toLowerCase() })) });
const variant = (size: string, color: string, more: object = {}) => ({
  id: `size:${size}|color:${color}-${"x".repeat(40)}`,
  optionSignature: [`size:${size}`, `color:${color}`].sort().join("|"),
  optionValues: [{ optionId: "size", optionLabel: "Size", valueId: size, valueLabel: size.toUpperCase() }, { optionId: "color", optionLabel: "Color", valueId: color, valueLabel: color }],
  stock: 3,
  ...more
});

const bag: ProductFeed["products"][number] = { _id: "6a660963372f9b6f8fbc5e01", name: 'Bag "Eid" & more', slug: "bag", description: "", category: "Bags", images: ["https://res.cloudinary.com/demo/image/upload/v1/bag.webp"], price: 2499, discountPrice: null, stock: 0 };
const dress: ProductFeed["products"][number] = {
  _id: "6a660963372f9b6f8fbc5e02", name: "Dress", slug: "dress", description: "Soft lawn\u0007", category: "Women", images: ["/dress.jpg", "/back.jpg"], price: 2000, discountPrice: 1600, saleEndsAt: "2026-12-31T18:59:59.999Z", stock: 6,
  options: [option("size", "Select size", "button", ["S", "L"]), option("color", "Shade", "color", ["Red", "Blue"])],
  variants: [variant("s", "red"), variant("l", "red", { price: 2500, discountPrice: 2000, stock: 0, image: "/red-l.jpg" }), variant("s", "blue", { enabled: false }), variant("xl", "red")],
  attributes: [{ key: "gender", label: "Gender", type: "text", value: "Women" }, { key: "brand", label: "Brand", type: "text", value: "Khaadi Test", showOnStorefront: false }]
};
const feed = (products = [bag, dress], isOpen = true): ProductFeed => ({ storeName: "Demo", currency: "PKR", isOpen, products });
const items = (reader: FeedReader = "google", data = feed()) => feedItems(data, reader, "https://demo.pk", now).map((item) => Object.fromEntries(item));

describe("the product list for Google and Meta", () => {
  it("has one item for every size and colour that a shopper can choose", () => {
    const list = items();
    expect(list.map((item) => item["g:title"])).toEqual(['Bag "Eid" & more', "Dress - S, Red", "Dress - L, Red"]);
    expect(new Set(list.map((item) => item["g:id"])).size).toBe(3);
    for (const item of list) expect(item["g:id"]!.length).toBeLessThanOrEqual(50);
    expect(list[1]).toMatchObject({ "g:item_group_id": dress._id, "g:size": "S", "g:color": "Red", "g:gender": "female", "g:brand": "Demo", "g:condition": "new", "g:description": "Soft lawn\u0007" });
  });

  it("says the same price and stock as the store", () => {
    const [soldOut, small, large] = items();
    expect(soldOut).toMatchObject({ "g:price": "2499.00 PKR", "g:availability": "out_of_stock" });
    expect(soldOut).not.toHaveProperty("g:sale_price");
    expect(small).toMatchObject({ "g:price": "2000.00 PKR", "g:sale_price": "1600.00 PKR", "g:availability": "in_stock", "g:sale_price_effective_date": "2026-12-25T10:00Z/2026-12-31T18:59Z" });
    expect(large).toMatchObject({ "g:price": "2500.00 PKR", "g:sale_price": "2000.00 PKR", "g:availability": "out_of_stock", "g:image_link": "https://demo.pk/red-l.jpg" });

    // The link opens exactly that size in the store, with that price.
    const id = new URL(large!["g:link"]!).searchParams.get("variant");
    const options = normalizeProductOptions(dress);
    const view = productView(dress, options, selectionOfVariant(dress, options, id), {});
    expect([view.originalPrice, view.price, view.canBuy, view.chosen.map((choice) => choice.valueLabel)]).toEqual([2500, 2000, false, ["L", "Red"]]);
    expect(selectionOfVariant(dress, options, dress.variants![2]!.id)).toEqual({});
    expect(selectionOfVariant(dress, options, "made-up")).toEqual({});
  });

  it("uses the words each company knows", () => {
    expect(items("meta").map((item) => item["g:availability"])).toEqual(["out of stock", "in stock", "out of stock"]);
    expect(items("meta")[0]).toMatchObject({ "g:item_group_id": bag._id, "g:google_product_category": "166", "g:image_link": "https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,c_limit,w_1200/v1/bag.webp" });
    expect(items("google")[0]).not.toHaveProperty("g:item_group_id");
    expect(items("google")[0]).toMatchObject({ "g:identifier_exists": "no" });
  });

  it("never offers what cannot be bought", () => {
    expect(items("google", feed([{ ...bag, stock: 5 }], false))[0]).toMatchObject({ "g:availability": "out_of_stock" });
    expect(items("google", feed([{ ...bag, images: [] }, { ...bag, price: 0 }]))).toEqual([]);
    // A "sale" price that is not lower is simply the price a shopper pays.
    expect(items("google", feed([{ ...bag, discountPrice: 2600 }]))[0]).toMatchObject({ "g:price": "2600.00 PKR" });
  });

  it("is a valid file, whatever the names are", () => {
    const xml = productFeedXml(feed(), "google", "https://demo.pk", now);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">')).toBe(true);
    expect(xml).toContain("<g:title>Bag &quot;Eid&quot; &amp; more</g:title>");
    expect(xml).toContain("<g:description>Soft lawn</g:description>");
    expect(xml.match(/<item>/g)).toHaveLength(3);
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
  });
});

describe("a link to one size", () => {
  it("tells search engines the price of that size", () => {
    const page: SeoPage = { found: true, storeName: "Demo", language: "en", title: "Dress", description: "", image: "", noindex: false, product: { name: "Dress", sku: "", images: [], price: 1600, currency: "PKR", inStock: true, rating: null, variants: [{ id: "l", price: 2000, inStock: false }] } };
    const offer = (variantId?: string) => JSON.parse(describePage("<html lang=\"en\"><head><title>x</title></head></html>", page, "https://demo.pk", "/products/dress", variantId).match(/ld\+json">(.*?)<\/script>/)![1]!).offers;
    expect(offer("l")).toMatchObject({ price: 2000, availability: "https://schema.org/OutOfStock", url: "https://demo.pk/products/dress?variant=l" });
    expect(offer("made-up")).toMatchObject({ price: 1600, url: "https://demo.pk/products/dress" });
    expect(offer()).toMatchObject({ price: 1600, availability: "https://schema.org/InStock" });
  });
});
