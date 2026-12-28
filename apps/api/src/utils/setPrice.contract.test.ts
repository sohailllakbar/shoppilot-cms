import { describe, expect, it } from "vitest";
import { discountLinesOf as storeLines, lowestPrice as storeLowest, priceNow, setSaving as storeSaving } from "../../../../packages/shared/src";
import { discountLinesOf } from "./discountLines.js";
import { offerSavings, type SetOffer } from "./offerSavings.js";
import { currentPrice } from "./salePrices.js";
import { lowestPrice, setSaving } from "./setPrice.js";

const perfume = { price: 4000, discountPrice: null, variants: [{ price: 4000 }, { price: 7000, discountPrice: 6500 }, { price: 1000, enabled: false }] };
const candle = { price: 1500, discountPrice: 1200, variants: [] };

describe("the price of a set", () => {
  it("is the same in the store and in the API", () => {
    for (const product of [perfume, candle, { price: 99.99 }, { price: 10, variants: [{ price: null }, { price: 12 }] }]) {
      expect(storeLowest(product)).toBe(lowestPrice(product));
      for (const variant of [null, ...(product.variants ?? [])]) expect(priceNow(product, variant)).toBe(currentPrice(product, variant));
    }
    for (const terms of [{ percent: 10 }, { percent: 33 }, { price: 4999 }, { price: 1 }, { price: 99999 }]) {
      for (const products of [[{ price: 4000, lowest: 4000 }, { price: 1200, lowest: 1200 }], [{ price: 6500, lowest: 4000 }, { price: 1200, lowest: 1200 }], [{ price: 19.99, lowest: 19.99 }, { price: 0.35, lowest: 0.2 }]]) {
        expect(storeSaving(terms, products)).toBe(setSaving(terms, products));
      }
    }
  });

  it("takes percent off what the chosen sizes cost", () => {
    expect(lowestPrice(perfume)).toBe(4000);
    expect(setSaving({ percent: 10 }, [{ price: 6500, lowest: 4000 }, { price: 1200, lowest: 1200 }])).toBe(770);
  });

  it("with its own price, never gives a dearer size away", () => {
    const small = setSaving({ price: 4500 }, [{ price: 4000, lowest: 4000 }, { price: 1200, lowest: 1200 }]);
    expect(small).toBe(700);
    expect(setSaving({ price: 4500 }, [{ price: 6500, lowest: 4000 }, { price: 1200, lowest: 1200 }])).toBe(small);
  });

  it("saves nothing when a sale has made the products cheaper than the set", () => {
    expect(setSaving({ price: 4500 }, [{ price: 3000, lowest: 3000 }, { price: 900, lowest: 900 }])).toBe(0);
  });
});

describe("the savings in a bag", () => {
  const set = (id: string, products: Array<[string, number]>, terms: { percent?: number; price?: number }): SetOffer => ({ id, name: id, products: products.map(([product, lowest]) => ({ id: product, lowest })), ...terms });
  const look = set("Look", [["dress", 3000], ["scarf", 1000]], { price: 3500 });
  const line = (product: string, price: number, quantity = 1) => ({ product, price, quantity });

  it("needs every product of the set", () => {
    expect(offerSavings([line("dress", 3000, 4)], [look])).toEqual([]);
    expect(offerSavings([line("dress", 3000), line("scarf", 1000), line("bag", 9000)], [look])).toEqual([{ offer: "Look", label: "Set: Look", amount: 500 }]);
  });

  it("counts as often as the set is complete", () => {
    expect(offerSavings([line("dress", 3000, 3), line("scarf", 1000, 2)], [look])).toEqual([{ offer: "Look", label: "Set: Look × 2", amount: 1000 }]);
    // Two sizes of the same dress are two lines in the bag.
    expect(offerSavings([line("dress", 3000), line("dress", 3400), line("scarf", 1000, 2)], [look])[0]).toMatchObject({ label: "Set: Look × 2", amount: 1000 });
  });

  it("reduces the dearer size first", () => {
    const tenth = set("Tenth", [["dress", 3000], ["scarf", 1000]], { percent: 10 });
    expect(offerSavings([line("dress", 3000), line("dress", 5000), line("scarf", 1000)], [tenth])[0]?.amount).toBe(600);
  });

  it("uses each piece once, for the set that saves most", () => {
    const big = set("Big", [["dress", 3000], ["bag", 6000]], { price: 7000 });
    expect(offerSavings([line("dress", 3000), line("scarf", 1000), line("bag", 6000)], [look, big])).toEqual([{ offer: "Big", label: "Set: Big", amount: 2000 }]);
    expect(offerSavings([line("dress", 3000, 2), line("scarf", 1000), line("bag", 6000)], [look, big]).map(({ amount }) => amount)).toEqual([2000, 500]);
  });

  it("is quick with a very large bag, and never takes off more than the bag costs", () => {
    const free = set("Cheap", [["dress", 3000], ["scarf", 1000]], { percent: 90 });
    const [saving] = offerSavings([line("dress", 3000, 100_000), line("scarf", 1000, 100_000)], [look, free]);
    expect(saving?.amount).toBe(360_000_000);
  });
});

describe("the lines that explain a discount", () => {
  it.each([
    [{ discount: 0, discountLines: [] }, []],
    [{ discount: 500, couponCode: "EID" }, [{ label: "Discount (EID)", amount: 500 }]],
    [{ discount: 500 }, [{ label: "Discount", amount: 500 }]],
    [{ discount: 700, couponCode: "EID", discountLines: [{ label: "Set: Look", amount: 500 }, { label: "Code EID", amount: 200 }] }, [{ label: "Set: Look", amount: 500 }, { label: "Code EID", amount: 200 }]],
    // Somebody changed the amount by hand, so the reasons are not true any more.
    [{ discount: 900, discountLines: [{ label: "Set: Look", amount: 500 }] }, [{ label: "Discount", amount: 900 }]]
  ])("%j", (order, lines) => {
    expect(discountLinesOf(order)).toEqual(lines);
    expect(storeLines(order)).toEqual(lines);
  });
});
