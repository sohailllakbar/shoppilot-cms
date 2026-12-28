import { describe, expect, it } from "vitest";
import { changesPayload, emptyProductForm, findProblem, formFromProduct, movedPrice, newOption, productPayload, syncVariants, withChoices, type ProductForm } from "../../../admin/app/products/productData";
import type { Product } from "../../../admin/app/products/types";
import { createProductSchema, updateProductSchema } from "../validators/product.validation.js";
import { personalTextChoice, personalTextId as sharedTextId } from "../../../../packages/shared/src/productPage/extras";
import { needsOptionChoice } from "../../../../packages/shared/src/productOptions";
import { personalTextId } from "./personal-text.js";
import { movedPrice as savedPrice } from "./salePrices.js";

const category = "a".repeat(24);
const size = withChoices(newOption("size"), ["S", "M"]);
const color = withChoices(newOption("color"), ["Black", "Red"]);
const form = (extra: Partial<ProductForm> = {}): ProductForm => ({ ...emptyProductForm(), name: "Lawn Suit", category, price: "4590", ...extra });
const accepted = (value: ProductForm) => createProductSchema.safeParse({ body: productPayload(value) });
const stocks = (variants: ReturnType<typeof syncVariants>) => variants.map((variant) => [variant.title, variant.stock]);

describe("product form", () => {
  it("saves a product with only a name, a category and a price", () => {
    const result = accepted(form());
    expect(result.success).toBe(true);
    const payload = productPayload(form());
    expect([payload.slug, payload.stock, payload.variants]).toEqual(["lawn-suit", 0, []]);
    expect(payload.sku).toMatch(/^LAWN-SUIT-[A-Z0-9]{4}$/);
    expect(accepted(form({ name: "لان سوٹ" })).success).toBe(true);
  });

  it("keeps what was typed when sizes and colours change", () => {
    const sizes = syncVariants([size], []).map((variant, index) => ({ ...variant, stock: [3, 5][index] ?? 0 }));
    const both = syncVariants([size, color], sizes);
    expect(stocks(both)).toEqual([["S / Black", 3], ["S / Red", 0], ["M / Black", 5], ["M / Red", 0]]);
    const more = syncVariants([withChoices(size, ["S", "M", "L"]), color], both.map((variant) => ({ ...variant, image: variant.title.endsWith("Red") ? "https://x.test/red.jpg" : "" })));
    expect(stocks(more).slice(4)).toEqual([["L / Black", 0], ["L / Red", 0]]);
    expect(more[5]?.image).toBe("https://x.test/red.jpg");
    expect(stocks(syncVariants([size], both.map((variant) => ({ ...variant, stock: 2 }))))).toEqual([["S", 4], ["M", 4]]);
  });

  it("sends rows, totals and names the API accepts", () => {
    const variants = syncVariants([size, color], []).map((variant, index) => ({ ...variant, stock: index + 1, enabled: index !== 3 }));
    const value = form({ options: [size, color], variants });
    const result = accepted(value);
    expect(result.success).toBe(true);
    const payload = productPayload({ ...value, sku: "K1" });
    expect([payload.stock, payload.sizes, payload.colors, payload.variants.map((variant) => variant.sku)]).toEqual([6, ["S", "M"], ["Black", "Red"], ["K1-S-BLACK", "K1-S-RED", "K1-M-BLACK", "K1-M-RED"]]);
    const together = productPayload({ ...value, countEach: false, stock: "9" });
    expect([together.stock, together.variants, together.options.length]).toEqual([9, [], 2]);
  });

  it("gives every choice its own id, also in Urdu", () => {
    const urdu = withChoices(newOption("color"), ["کالا", "لال", "کالا"]);
    expect(urdu.choices.map((choice) => choice.id)).toEqual(["option", "option-2"]);
    const later = withChoices(urdu, ["لال", "نیلا"]);
    expect(later.choices.map((choice) => choice.id)).toEqual(["option-2", "option"]);
    expect(accepted(form({ options: [urdu], variants: syncVariants([urdu], []) })).success).toBe(true);
  });

  it("opens an older product without changing how it is sold", () => {
    const old = { name: "Shirt", slug: "shirt", category, price: 100, discountPrice: null, stock: 7, sku: "S1", images: [], sizes: ["S", "M"], colors: ["Navy"], tags: ["a", "b"], isActive: true, isFeatured: false } as unknown as Product;
    const opened = formFromProduct(old);
    expect([opened.countEach, opened.options.map((option) => option.id)]).toEqual([false, ["size", "color"]]);
    const payload = productPayload(opened);
    expect([payload.stock, payload.sizes, payload.colors, payload.variants, payload.sku, payload.slug, payload.tags]).toEqual([7, ["S", "M"], ["Navy"], [], "S1", "shirt", ["a", "b"]]);
    expect(accepted(opened).success).toBe(true);
  });

  it("sends the stock only when the owner changed it", () => {
    const options = [size];
    const product = { ...productPayload(form({ options, variants: syncVariants(options, []).map((variant) => ({ ...variant, stock: 4 })) })), _id: "b".repeat(24) } as unknown as Product;
    const opened = formFromProduct(product);
    const text = changesPayload({ ...opened, description: "New text" }, product);
    expect([text.description, "stock" in text, "variants" in text, "options" in text]).toEqual(["New text", false, false, false]);
    const parsed = updateProductSchema.parse({ params: { id: product._id }, body: text });
    expect(["stock", "variants", "options", "sizes"].filter((field) => (parsed.body as Record<string, unknown>)[field] !== undefined)).toEqual([]);
    const counted = changesPayload({ ...opened, variants: opened.variants.map((variant) => ({ ...variant, stock: 1 })) }, product);
    expect([counted.stock, counted.variants?.length]).toEqual([2, 2]);
  });

  it("names the first thing to correct", () => {
    const problem = (extra: Partial<ProductForm>) => findProblem(form(extra))?.field ?? null;
    expect([problem({}), problem({ name: " " }), problem({ category: "" }), problem({ price: "" }), problem({ discountPrice: "5000" }), problem({ stock: "1.5" })]).toEqual([null, "name", "category", "price", "discountPrice", "stock"]);
    const variants = syncVariants([size], []);
    expect([problem({ options: [size], variants }), problem({ options: [size], variants: variants.map((variant) => ({ ...variant, enabled: false })) })]).toEqual([null, "options"]);
  });
});

describe("the optional parts of a product page", () => {
  const photo = (name: string) => `https://example.com/${name}.jpg`;
  const full = () =>
    form({
      stock: "2",
      goesWith: [{ _id: "64b000000000000000000002", name: "Chain", images: [], isActive: true }],
      photoStory: [{ image: photo("a"), title: "Made by hand", text: "" }, { image: "", title: " ", text: "" }],
      beforeAfter: { before: photo("b"), after: photo("c"), note: "" },
      personalText: { label: " Engraving ", hint: "A name", maxLength: "12", isRequired: true }
    });

  it("are empty for most products, and accepted by the API when they are used", () => {
    expect(productPayload(form())).toMatchObject({ goesWith: [], photoStory: [], beforeAfter: null, personalText: null, lastsDays: null });
    const value = full();
    expect(findProblem(value)).toBeNull();
    const read = accepted(value);
    expect(read.success).toBe(true);
    expect(read.data?.body).toMatchObject({
      goesWith: ["64b000000000000000000002"],
      photoStory: [{ image: photo("a"), title: "Made by hand", text: "" }],
      beforeAfter: { before: photo("b"), after: photo("c") },
      personalText: { label: "Engraving", maxLength: 12, isRequired: true }
    });
  });

  it("stay as they were when the owner changes something else", () => {
    const payload = productPayload(full());
    const saved = { ...payload, _id: "p", goesWith: full().goesWith, createdAt: "", updatedAt: "" } as unknown as Product;
    const again = changesPayload({ ...formFromProduct(saved), description: "New" }, saved);
    for (const part of ["goesWith", "photoStory", "beforeAfter", "personalText"] as const) expect(again[part]).toEqual(payload[part]);
    // Ids alone, as lists send them, are not lost either.
    expect(formFromProduct({ ...saved, goesWith: ["64b000000000000000000002"] } as Product).goesWith.map(({ _id }) => _id)).toEqual(["64b000000000000000000002"]);
  });

  it("say what is missing", () => {
    const text = full().personalText!;
    const problemOf = (extra: Partial<ProductForm>) => findProblem({ ...full(), ...extra })?.message ?? "";
    expect(problemOf({ personalText: { ...text, label: " " } })).toContain("what the buyer writes");
    for (const lastsDays of ["", "0", "2.5", "366"]) expect(problemOf({ lastsDays })).toContain("from 1 to 365");
    expect(productPayload({ ...full(), lastsDays: "45" }).lastsDays).toBe(45);
    for (const maxLength of ["", "0", "2.5", "201"]) expect(problemOf({ personalText: { ...text, maxLength } })).toContain("from 1 to 200");
    expect(problemOf({ beforeAfter: { before: photo("b"), after: "", note: "" } })).toContain("two photos");
    expect(problemOf({ photoStory: [{ image: "", title: "Made by hand", text: "" }] })).toContain("no photo yet");
    // Opened and left empty: nothing is wrong, and nothing is saved.
    const opened = { ...full(), beforeAfter: { before: "", after: "", note: "" }, photoStory: [{ image: "", title: "", text: "" }] };
    expect(findProblem(opened)).toBeNull();
    expect(productPayload(opened)).toMatchObject({ beforeAfter: null, photoStory: [] });
  });

  it("call the buyer's text the same in the store and in the API", () => {
    expect(sharedTextId).toBe(personalTextId);
    expect(personalTextChoice({ label: "Engraving", maxLength: 12 }, " Ali ")).toEqual([{ optionId: personalTextId, optionLabel: "Engraving", valueId: "text", valueLabel: "Ali" }]);
    expect(personalTextChoice({ label: "Engraving", maxLength: 12 }, "  ")).toEqual([]);
    expect(personalTextChoice(null, "Ali")).toEqual([]);
    const ring = { stock: 1, personalText: { label: "Engraving", isRequired: true } };
    expect(needsOptionChoice(ring)).toBe(true);
    expect(needsOptionChoice({ ...ring, personalText: { label: "Engraving", isRequired: false } })).toBe(false);
  });
});

it("shows the same new price that the API saves", () => {
  for (const price of [0, 0.5, 9.99, 45, 99, 100, 1999, 2500.5, 32900]) for (const percent of [-90, -33, -5, 1, 7, 10, 300]) expect(movedPrice(price, percent)).toBe(savedPrice(price, percent));
});
