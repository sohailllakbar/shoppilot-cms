import { describe, expect, it } from "vitest";
import { currentPrice, ownPrices, reducedPrice, salePriceChanges, type PricedProduct, type RunningSale } from "./salePrices.js";

const until = new Date("2026-12-31T18:59:59.999Z");
const sale = (percent: number, id = "aaaaaaaaaaaaaaaaaaaaaaaa"): RunningSale => ({ id, name: `${percent}% off`, percent, endDate: until });

/** Saves the changes the way the database does. */
const save = (product: PricedProduct, changes: Record<string, unknown> | null): PricedProduct => {
  const saved = structuredClone(product);
  for (const [path, value] of Object.entries(changes ?? {})) {
    const [field, index] = path.split(".");
    if (field === "variants") saved.variants![Number(index)]!.discountPrice = value as number | null;
    else Object.assign(saved, { [path]: value });
  }
  return saved;
};
const run = (product: PricedProduct, ...sales: Array<RunningSale | null>) => sales.reduce((current, next) => save(current, salePriceChanges(current, next)), product);
const shopperPrices = (product: PricedProduct) => [product.discountPrice ?? null, ...(product.variants ?? []).map((variant) => variant.discountPrice ?? null)];

describe("sale prices", () => {
  it("rounds down, so nobody gets less than the promised percent", () => {
    expect(reducedPrice(2000, 20)).toBe(1600);
    expect(reducedPrice(1999, 20)).toBe(1599);
    expect(reducedPrice(1500, 20)).toBe(1200);
    expect(reducedPrice(45, 10)).toBe(40.5);
    expect(reducedPrice(19.99, 15)).toBe(16.99);
    expect(reducedPrice(149.9, 33)).toBe(100.43);
    for (let price = 1; price < 500; price += 1) for (const percent of [1, 7, 15, 33, 50, 90]) {
      const reduced = reducedPrice(price, percent);
      expect(reduced).toBeGreaterThanOrEqual(0);
      expect(reduced).toBeLessThanOrEqual((price * (100 - percent)) / 100 + 1e-9);
    }
  });

  const dress: PricedProduct = {
    price: 2000,
    discountPrice: null,
    variants: [{ id: "s" }, { id: "xl", price: 2500, discountPrice: null }, { id: "xxl", price: 3000, discountPrice: 1000 }]
  };

  it("gives the sale's price, and puts everything back afterwards", () => {
    const onSale = run(dress, sale(20));
    // A size without its own price follows the product, and a lower price of its own stays.
    expect(shopperPrices(onSale)).toEqual([1600, null, 2000, 1000]);
    expect(onSale.saleEndsAt).toEqual(until);
    expect(salePriceChanges(onSale, sale(20))).toBeNull();

    const after = run(onSale, null);
    expect(shopperPrices(after)).toEqual([null, null, null, 1000]);
    expect(after).toMatchObject({ sale: null, saleEndsAt: null });
    expect(salePriceChanges(after, null)).toBeNull();
  });

  it("keeps the owner's prices through several sales, one after the other", () => {
    const own = { ...dress, discountPrice: 1700 };
    const onSale = run(own, sale(10), sale(50, "bbbbbbbbbbbbbbbbbbbbbbbb"), sale(20));
    expect(shopperPrices(onSale)).toEqual([1600, null, 2000, 1000]);
    expect(ownPrices(onSale).discountPrice).toBe(1700);
    expect(ownPrices(onSale).variant("xxl")).toBe(1000);
    expect(shopperPrices(run(onSale, null))).toEqual([1700, null, null, 1000]);
  });

  it("does not name an end day when the product's own price is already lower", () => {
    const cheap = run({ price: 2000, discountPrice: 1500 }, sale(20));
    expect(cheap).toMatchObject({ discountPrice: 1500 });
    expect(cheap.saleEndsAt ?? null).toBeNull();
    expect(shopperPrices(run(cheap, null))).toEqual([1500]);
  });

  it("moves the end day when only that changed", () => {
    const later = new Date("2027-01-05T18:59:59.999Z");
    expect(salePriceChanges(run(dress, sale(20)), { ...sale(20), endDate: later })).toEqual({ saleEndsAt: later });
  });

  it("reads the price a shopper pays", () => {
    expect(currentPrice({ price: 100 })).toBe(100);
    expect(currentPrice({ price: 100, discountPrice: 80 }, { price: null, discountPrice: 5 })).toBe(80);
    expect(currentPrice({ price: 100, discountPrice: 80 }, { price: 120 })).toBe(120);
    expect(currentPrice({ price: 100 }, { price: 120, discountPrice: 0 })).toBe(0);
  });
});
