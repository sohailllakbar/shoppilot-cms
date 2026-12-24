import { describe, expect, it } from "vitest";
import { rankProducts, searchPatterns } from "./search.js";

const finds = (search: string, text: string) => searchPatterns(search).every((pattern) => new RegExp(pattern, "iu").test(text));

describe("searching products", () => {
  it("finds words in any order, in the singular or plural", () => {
    expect(finds("dress floral", "Women Floral Dress")).toBe(true);
    expect(finds("dresses", "Women Floral Dress")).toBe(true);
    expect(finds("dress", "Summer Dresses")).toBe(true);
    expect(finds("accessories", "Hair accessory")).toBe(true);
    expect(finds("snea", "Canvas Sneakers")).toBe(true);
    expect(finds("shoes for the kids", "Kids shoe")).toBe(true);
    expect(finds("dress red", "Women Floral Dress")).toBe(false);
  });

  it("knows women from men, and other names for the same thing", () => {
    expect(finds("men shirt", "Women Shirt")).toBe(false);
    expect(finds("men's shirt", "Men Shirt")).toBe(true);
    expect(finds("mens shirt", "Men’s Shirt")).toBe(true);
    expect(finds("ladies", "Women")).toBe(true);
    expect(finds("gents", "Men Kurta")).toBe(true);
  });

  it("is safe with symbols and other alphabets", () => {
    expect(searchPatterns("(").length).toBe(0);
    expect(finds("t-shirt (red)", "Red T-Shirt")).toBe(true);
    expect(finds("a+b", "a+b set")).toBe(true);
    expect(finds("لباس", "نیا لباس")).toBe(true);
    expect(searchPatterns("a b c d e f g h i j").length).toBeLessThanOrEqual(6);
  });

  it("puts what the product is before what its text only mentions", () => {
    const day = (value: number) => new Date(2026, 0, value);
    const products = [
      { name: "Canvas Sneakers", categoryText: "Shoes", isFeatured: true, createdAt: day(9) },
      { name: "Lawn Suit", categoryText: "Dresses", tags: [], isFeatured: false, createdAt: day(3) },
      { name: "Floral Dress", categoryText: "Dresses", tags: ["dress"], isFeatured: false, createdAt: day(1) },
      { name: "Dress", categoryText: "", isFeatured: false, createdAt: day(1) }
    ];
    expect(rankProducts(products, searchPatterns("dress"), "dress").map((item) => item.name)).toEqual(["Dress", "Floral Dress", "Lawn Suit", "Canvas Sneakers"]);
  });
});
