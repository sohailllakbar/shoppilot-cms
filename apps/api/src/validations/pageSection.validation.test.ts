import { describe, expect, it } from "vitest";
import { createPageSectionSchema, updatePageSectionSchema } from "./pageSection.validation.js";

const id = "a".repeat(24);
const problems = (type: string, settings: unknown) => {
  const checked = createPageSectionSchema.safeParse({ body: { pageKey: "home", type, settings } });
  return checked.success ? [] : checked.error.issues.map((issue) => issue.message);
};

describe("the settings of the home page blocks", () => {
  it("accepts complete ones", () => {
    expect(problems("shop_look", { points: [{ product: id, x: 20, y: 80.5 }] })).toEqual([]);
    expect(problems("product_tabs", { tabs: [{ label: "New", source: "latest_products" }, { label: "Lawn", source: "category_products", category: id }] })).toEqual([]);
    expect(problems("shop_videos", { videos: [{ url: "https://youtu.be/abcdefghijk", product: id }] })).toEqual([]);
  });

  it("explains in plain words what is missing", () => {
    expect(problems("product_tabs", { tabs: [] })).toEqual(["Please add a tab"]);
    expect(problems("product_tabs", { tabs: [{ label: "Lawn", source: "category_products" }] })).toEqual(["Please choose a category for this tab"]);
    expect(problems("shop_videos", { videos: [{ url: "http://shop.test/a.mp4", product: id }] })).toEqual(["A video link must start with https://"]);
    expect(problems("shop_look", { points: [{ product: "x", x: 120, y: 0 }] })).toHaveLength(2);
  });

  it("says what is missing in the newer blocks", () => {
    const nowhere = { type: "none", value: "", label: "" };
    expect(problems("promise_line", { items: [] })).toEqual(["Please write a promise"]);
    expect(problems("need_links", { items: [{ label: "Oily skin", image: "", link: nowhere }] })).toEqual(["Please choose where every choice goes"]);
    expect(problems("before_after", { before: "https://a.test/1.jpg", after: "" })).toEqual(["Please choose the photo again"]);
    expect(problems("need_links", { items: [{ label: "Oily skin", image: "", link: { type: "custom", value: "javascript:alert(1)", label: "" } }] })).toHaveLength(1);
  });

  it("does not accept a script as a video", () => {
    expect(problems("shop_videos", { videos: [{ url: "javascript:alert(1)", product: id }] })).not.toEqual([]);
  });

  it("checks a change too, and leaves the other blocks free", () => {
    expect(updatePageSectionSchema.safeParse({ params: { id }, body: { type: "product_tabs", settings: { tabs: [] } } }).success).toBe(false);
    expect(updatePageSectionSchema.safeParse({ params: { id }, body: { isActive: false } }).success).toBe(true);
    expect(problems("banner", { anything: true })).toEqual([]);
  });
});
