import { describe, expect, it } from "vitest";
import { buildCatalogFilters, choiceFilters, factFilters, onSaleFilter, splitChoices } from "./catalog-filters.js";

const variant = (size: string, stock: number) => ({ enabled: true, stock, optionValues: [{ optionLabel: "Size", valueLabel: size }] });

describe("catalog filters", () => {
  it("lists sizes in the order shoppers expect", () => {
    const { sizes } = buildCatalogFilters([{ price: 1, sizes: ["40", "XL", "One Size", "S", "36", "4Y", "2Y", "XXL", "M", "10Y"] }]);
    expect(sizes).toEqual(["S", "M", "XL", "XXL", "36", "40", "2Y", "4Y", "10Y", "One Size"]);
  });

  it("offers only sizes that are in stock, and joins the same colour written differently", () => {
    const filters = buildCatalogFilters([
      { price: 100, options: [{ name: "Size", choices: [{ label: "M" }, { label: "L" }, { label: "XL", enabled: false }] }], variants: [variant("M", 2), variant("L", 0), variant("XL", 5)] },
      { price: 300, discountPrice: 50, colors: ["Black", "Navy, dotted"], sizes: [] },
      { price: 200, options: [{ name: "Colour", choices: [{ label: "black", colorHex: "#111111" }, { label: "Red" }] }] }
    ]);
    expect(filters.sizes).toEqual(["M"]);
    expect(filters.colors).toEqual([{ label: "Black", hex: "#111111" }, { label: "Red", hex: "" }]);
    expect(filters.price).toEqual({ min: 50, max: 200 });
    expect(buildCatalogFilters([]).price).toBeNull();
  });

  it("offers \"on sale\" only when a shopper really pays less", () => {
    const hasSale = (...prices: Array<[price: number, discountPrice?: number | null]>) => buildCatalogFilters(prices.map(([price, discountPrice]) => ({ price, discountPrice }))).hasSale;
    expect(hasSale([100], [100, null], [100, 100])).toBe(false);
    expect(hasSale([100], [100, 90])).toBe(true);
    // null is less than every number for the database, so it has to be left out by name.
    expect(onSaleFilter()).toEqual({ discountPrice: { $gte: 0 }, $expr: { $lt: ["$discountPrice", "$price"] } });
  });

  it("reads the chosen sizes and colours", () => {
    expect(splitChoices(" M, L,,M ")).toEqual(["M", "L"]);
    expect(choiceFilters({ size: " , " })).toEqual([]);
    const [filter] = choiceFilters({ size: "M,2.5", color: "Black" });
    const values = filter!.$or![0]!.variants.$elemMatch.optionValues.$all;
    expect(values).toHaveLength(2);
    expect(values[0].$elemMatch.valueLabel.test("m")).toBe(true);
    expect(values[0].$elemMatch.valueLabel.test("XM")).toBe(false);
    expect(values[0].$elemMatch.valueLabel.test("2x5")).toBe(false);
  });

  it("offers the answers to each question, and leaves out sentences and questions that change nothing", () => {
    const facts = (...given: Array<[key: string, value: unknown, type?: string]>) => ({ price: 1, attributes: given.map(([key, value, type = "select"]) => ({ key, label: key.toUpperCase(), type, value })) });
    const { attributes } = buildCatalogFilters([
      facts(["metal", "Gold"], ["brand", "Noor"], ["care", "Keep dry"], ["weight", "3.2 g", "text"], ["ingredients", "Aqua, Glycerin", "textarea"], ["waterproof", true, "boolean"]),
      facts(["metal", "gold "], ["brand", "Noor"], ["weight", "4.1 g", "text"], ["note", "This one is a long sentence that nobody would choose from a list"]),
      facts(["metal", "Silver"], ["brand", "Noor"], ["skin", ["Dry", "Oily"]])
    ]);
    expect(attributes).toEqual([
      { key: "metal", label: "METAL", values: ["Gold", "Silver"] },
      { key: "waterproof", label: "WATERPROOF", values: ["Yes"] },
      { key: "skin", label: "SKIN", values: ["Dry", "Oily"] }
    ]);
  });

  it("calls the choices what the shop calls them", () => {
    const ring = { price: 1, options: [{ name: "Ring size", choices: [{ label: "7" }] }, { name: "Metal", choices: [{ label: "Gold" }] }] };
    expect(buildCatalogFilters([ring])).toMatchObject({ sizes: ["7"], colors: [{ label: "Gold", hex: "" }], names: { size: "Ring size", color: "Metal" } });
    expect(buildCatalogFilters([{ price: 1, options: [{ name: "Color", choices: [{ label: "Red" }] }] }]).names).toEqual({ size: "Size", color: "Colour" });
  });

  it("joins answers to one question with \"or\", and different questions with \"and\"", () => {
    const filters = factFilters("metal:Gold|metal:Silver|carat:0.5|waterproof:Yes|broken|:x|y:") as Array<{ attributes: { $elemMatch: { key: string; value: { $in: unknown[] } } } }>;
    expect(filters.map((filter) => filter.attributes.$elemMatch.key)).toEqual(["metal", "carat", "waterproof"]);
    const [metal, carat, waterproof] = filters.map((filter) => filter.attributes.$elemMatch.value.$in);
    expect((metal![0] as RegExp).test("gold")).toBe(true);
    expect((metal![0] as RegExp).test("Rose gold")).toBe(false);
    expect(carat).toContain(0.5);
    expect(waterproof).toContain(true);
    expect(factFilters()).toEqual([]);
  });
});
