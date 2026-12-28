import { describe, expect, it } from "vitest";
import { readOffers, type MoreOffer } from "./offerSavings.js";

const line = (product: string, price: number, quantity = 1) => ({ product, price, quantity });
const offer = (change: Partial<MoreOffer> = {}): MoreOffer => ({ id: "more", name: "Buy 2, get 1 free", buy: 2, free: 1, percent: 100, includes: () => true, ...change });
const amount = (lines: ReturnType<typeof line>[], more: MoreOffer[]) => readOffers(lines, { more }).savings.map((saving) => saving.amount);

describe("buy some, get one free", () => {
  it("gives the cheapest of every three", () => {
    expect(amount([line("a", 100, 2)], [offer()])).toEqual([]);
    expect(amount([line("a", 100, 3)], [offer()])).toEqual([100]);
    expect(amount([line("a", 100), line("b", 90), line("c", 80), line("d", 70), line("e", 60), line("f", 50)], [offer()])).toEqual([130]);
    // The order in which somebody puts things in the bag does not matter.
    expect(amount([line("f", 50), line("c", 80), line("a", 100)], [offer()])).toEqual([50]);
  });

  it("counts each piece, also of one size", () => {
    expect(amount([line("a", 100, 7)], [offer()])).toEqual([200]);
    expect(amount([line("a", 100, 4)], [offer({ free: 2 })])).toEqual([200]);
    expect(amount([line("a", 100, 3)], [offer({ free: 2 })])).toEqual([100]);
    expect(amount([line("a", 100, 2)], [offer({ buy: 1 })])).toEqual([100]);
  });

  it("can take only a part off", () => {
    expect(amount([line("a", 999, 3)], [offer({ percent: 50 })])).toEqual([500]);
    expect(amount([line("a", 19.99, 3)], [offer({ percent: 50 })])).toEqual([10]);
  });

  it("looks only at the products it is for", () => {
    const only = offer({ includes: (product) => product !== "bag" });
    expect(amount([line("bag", 10), line("a", 100), line("b", 90)], [only])).toEqual([]);
    expect(amount([line("bag", 10), line("a", 100, 3)], [only])).toEqual([100]);
  });

  it("uses each piece for one offer, the best one first", () => {
    const half = offer({ id: "half", name: "Half", buy: 1, free: 1, percent: 50 });
    const { savings } = readOffers([line("a", 100, 3)], { more: [half, offer()] });
    expect(savings).toEqual([{ offer: "more", label: "Buy 2, get 1 free", amount: 100 }]);
    // Three of five make a group, and the other two are a pair.
    expect(readOffers([line("a", 100, 5)], { more: [half, offer()] }).savings.map(({ amount: off }) => off)).toEqual([100, 50]);
  });

  it("leaves what a set has used", () => {
    const set = { id: "set", name: "Look", price: 150, products: [{ id: "a", lowest: 100 }, { id: "b", lowest: 90 }] };
    expect(readOffers([line("a", 100), line("b", 90), line("c", 80)], { sets: [set], more: [offer()] }).savings).toEqual([{ offer: "set", label: "Set: Look", amount: 40 }]);
  });

  it("knows when one more piece is worth it", () => {
    const hints = (quantity: number) => readOffers([line("a", 100, quantity)], { more: [offer()] }).oneMore.length;
    expect([1, 2, 3, 4, 5].map(hints)).toEqual([0, 1, 0, 0, 1]);
  });

  it("is quick with a very large bag", () => {
    expect(amount([line("a", 100, 300_000), line("b", 50, 300_000)], [offer()])).toEqual([15_000_000]);
  });
});
