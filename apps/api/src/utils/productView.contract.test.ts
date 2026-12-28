import { describe, expect, it } from "vitest";
import { galleryStrips, isChoiceUnavailable, normalizeProductOptions, productPromises, productView, selectOption, shownSections } from "../../../../packages/shared/src";
import { previewNotes } from "../../../admin/app/website-builder/pages/product-detail/previewNotes";
import { changesIn, defaultForm, readingStyle, toForm, withReadingStyle } from "../../../admin/app/website-builder/pages/product-detail/productPageForm";
import { defaultSettings } from "../services/settings.service.js";
import { bestForPreview, exampleProduct } from "../../../admin/app/website-builder/pages/product-detail/usePreviewProduct";

const variant = (label: string, stock: number, prices: { price?: number; discountPrice?: number } = {}) => ({
  id: `v-${label}`,
  optionSignature: `size:${label.toLowerCase()}`,
  optionValues: [{ optionId: "size", optionLabel: "Size", valueId: label.toLowerCase(), valueLabel: label }],
  sku: `DRESS-${label}`,
  price: null,
  discountPrice: null,
  image: "",
  enabled: true,
  stock,
  ...prices
});

const dress = {
  ...exampleProduct,
  price: 5000,
  discountPrice: 4000,
  stock: 13,
  sku: "DRESS",
  colors: [],
  options: [{ id: "size", name: "Size", key: "size", type: "button", choices: ["S", "M", "L"].map((label) => ({ id: label.toLowerCase(), label, value: label.toLowerCase() })) }],
  variants: [variant("S", 3), variant("M", 0), variant("L", 10, { price: 6000, discountPrice: 4500 })]
} as unknown as typeof exampleProduct;

const options = normalizeProductOptions(dress);
const size = options[0]!;
const choose = (label: string) => selectOption(dress, options, {}, size.id, size.choices.find((choice) => choice.label === label)!.id);

describe("what the product page says for the choices made", () => {
  it("names no exact stock before a size is chosen", () => {
    expect(productView(dress, options, {}, {})).toMatchObject({ canBuy: true, needsChoice: true, price: 4000, originalPrice: 5000, savingsLabel: "20% off", stockLabel: "In stock", lowStockLabel: "" });
  });

  it("uses the stock, code and price of the chosen size", () => {
    expect(productView(dress, options, choose("S"), {})).toMatchObject({ stockLabel: "3 in stock", lowStockLabel: "Only 3 left", sku: "DRESS-S", price: 4000 });
    expect(productView(dress, options, choose("L"), {})).toMatchObject({ stockLabel: "10 in stock", lowStockLabel: "", price: 4500, originalPrice: 6000, savingsLabel: "25% off" });
  });

  it("does not offer a size that is sold out", () => {
    const isOut = (label: string) => isChoiceUnavailable(dress, options, {}, size.id, size.choices.find((choice) => choice.label === label)!.id);
    expect(["S", "M", "L"].map(isOut)).toEqual([false, true, false]);
  });

  it("follows the low stock settings", () => {
    expect(productView(dress, options, choose("S"), { productPageLowStockThreshold: 2 }).lowStockLabel).toBe("");
    expect(productView(dress, options, choose("S"), { productPageShowLowStockMessage: false }).lowStockLabel).toBe("");
  });

  it("says sold out, and never how many are left", () => {
    const gone = { ...dress, options: [], variants: [], sizes: [], stock: 0 };
    expect(productView(gone, [], {}, {})).toMatchObject({ canBuy: false, stockLabel: "Sold out", lowStockLabel: "" });
  });
});

describe("where the small photos go", () => {
  it("shows none for one photo", () => {
    expect(galleryStrips({}, 1)).toEqual({ left: false, bottom: false, phone: false, all: false });
    expect(galleryStrips({ productPageMediaLayout: "grid" }, 1).all).toBe(false);
  });

  it("shows all photos large on a computer, and still the small ones on a phone", () => {
    expect(galleryStrips({ productPageMediaLayout: "grid" }, 3)).toEqual({ left: false, bottom: false, phone: true, all: true });
    expect(galleryStrips({ productPageMediaLayout: "grid", productPageShowThumbnails: false }, 3).all).toBe(false);
  });

  it("keeps the second photo reachable on a clean page with zoom off", () => {
    expect(galleryStrips({ productPageMediaLayout: "clean", productPageZoomMode: "click" }, 2).bottom).toBe(false);
    expect(galleryStrips({ productPageMediaLayout: "clean", productPageZoomMode: "disabled" }, 2).bottom).toBe(true);
    expect(galleryStrips({ productPageShowThumbnails: false, productPageMediaLayout: "thumbs_left" }, 2).left).toBe(false);
    expect(galleryStrips({ productPageMobileGalleryMode: "swipe_only" }, 2).phone).toBe(false);
  });
});

describe("the information sections", () => {
  const on = (id: string, enabled = true) => ({ id, enabled });

  it("shows the product details once", () => {
    const ids = (sections: ReturnType<typeof on>[]) => shownSections(sections).map((section) => section.id);
    expect(ids([on("description"), on("specifications"), on("dynamicAttributes")])).toEqual(["description", "specifications"]);
    expect(ids([on("specifications", false), on("dynamicAttributes")])).toEqual(["dynamicAttributes"]);
  });
});

describe("the promises near the button", () => {
  it("does not call the help for choosing \"Care instructions\", as older stores saved it", () => {
    const saved = [{ id: "support" as const, title: "Care instructions", text: "Follow the product label and handle delicate materials with care." }];
    const help = productPromises(saved, { productPageCareInfoTitle: "Care instructions" }).find(({ id }) => id === "support");
    expect(help).toMatchObject({ title: "Product support", text: "Need help choosing? Contact support before ordering." });
    expect(productPromises([{ id: "support", title: "Talk to us" }]).find(({ id }) => id === "support")?.title).toBe("Talk to us");
  });

  it("keeps the owner's order and what they switched off", () => {
    const promises = productPromises([{ id: "payment", order: -1 }, { id: "delivery", order: 9, enabled: false }]);
    expect(promises[0]?.id).toBe("payment");
    expect(promises.at(-1)).toMatchObject({ id: "delivery", enabled: false });
  });
});

describe("the form of the product page editor", () => {
  const settings = defaultSettings as unknown as Parameters<typeof toForm>[0];

  it("sends only what the owner changed", () => {
    expect(changesIn(toForm(settings), settings)).toEqual({});
    expect(changesIn({ ...toForm(settings), productPagePrimaryCtaLabel: "Add to cart" }, settings)).toEqual({ productPagePrimaryCtaLabel: "Add to cart" });
  });

  it("goes back to parts that open with a tap", () => {
    const sections = defaultForm.productPageInfoSections;
    expect(readingStyle(sections)).toBe("tap");
    expect(readingStyle(withReadingStyle(sections, "open"))).toBe("open");
    expect(readingStyle(withReadingStyle(sections, "cards"))).toBe("cards");
    expect(withReadingStyle(withReadingStyle(sections, "cards"), "tap").map(({ displayMode }) => displayMode)).toEqual(sections.map(({ displayMode }) => displayMode));
  });
});

describe("the preview in the Product Detail builder", () => {
  it("restores the same page a new store starts with", () => {
    const plain = (value: unknown): unknown =>
      Array.isArray(value) ? value.map(({ id, enabled, order }: { id: string; enabled: boolean; order: number }) => ({ id, enabled, order })) : value;
    const fresh = defaultSettings as Record<string, unknown>;
    const names = Object.keys(defaultForm).filter((name) => name in fresh);
    expect(names.length).toBeGreaterThan(50);
    const of = (source: Record<string, unknown>) => Object.fromEntries(names.map((name) => [name, plain(source[name])]));
    expect(of(defaultForm)).toEqual(of(fresh));
  });

  const input = (changes: Partial<Parameters<typeof previewNotes>[0]> = {}) => ({
    form: defaultForm,
    product: { ...dress, images: ["a", "b"] },
    view: productView(dress, options, {}, defaultForm),
    hasOptions: true,
    hasSizes: true,
    hasSizeHelp: true,
    categoryName: "Women",
    attributeCount: 2,
    relatedCount: 3,
    returnsAreHidden: false,
    ...changes
  });

  it("explains a switch that is on but shows nothing", () => {
    const on = { ...defaultForm, productPageShowSizeGuide: true, productPageShowAttributes: true, productPageShowRelatedProducts: true };
    const notes = previewNotes(input({ form: on, product: { ...dress, images: ["a"] }, hasSizeHelp: false, attributeCount: 0, relatedCount: 0, returnsAreHidden: true })).join("\n");
    for (const words of ["This one has 1", 'category "Women"', "Nothing is answered yet", "Returns are not mentioned", "no other products"]) expect(notes).toContain(words);
  });

  it("does not claim there are no other products while they load", () => {
    expect(previewNotes(input({ relatedCount: null })).join("\n")).not.toContain("no other products");
  });

  it("starts with a product that shows the most of the page", () => {
    const plain = { ...dress, _id: "plain", images: [] };
    const photo = { ...dress, _id: "photo", images: ["a"] };
    const full = { ...dress, _id: "full", images: ["a", "b"] };
    expect(bestForPreview([plain, photo, full])?._id).toBe("full");
    expect(bestForPreview([plain, photo])?._id).toBe("photo");
    expect(bestForPreview([plain])?._id).toBe("plain");
    expect(bestForPreview([])).toBeUndefined();
  });
});
