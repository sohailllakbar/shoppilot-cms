import { describe, expect, it } from "vitest";
import { buildCatalogFilters, choiceFilters, onSaleFilter, splitChoices } from "./catalog-filters.js";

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
});
