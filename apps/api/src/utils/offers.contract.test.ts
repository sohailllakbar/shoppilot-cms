import { describe, expect, it } from "vitest";
import { biggestPromise, offerProblem, promisedPercent as adminPercent } from "../../../../packages/shared/src";
import { biggestDiscount, findTooBigPromise, promisedPercent } from "./offers.js";

// The setup checklist (API) and the pages where owners write (admin) must call the same words a promise.
describe("the discount a text promises", () => {
  it.each([
    ["Up to 40% off", 40],
    ["upto 40% off on everything", 40],
    ["FLAT 50%", 50],
    ["Save 15 percent today", 15],
    ["Eid Sale: 20% & 30% off", 30],
    ["Get 10% off your first order", 10],
    ["-30%", 30],
    ["12.5% discount", 12.5],
    ["Sale on 100% cotton", 0],
    ["Sale: 60% cotton, 40% polyester", 0],
    ["100% original", 0],
    ["Free delivery over Rs 5,000", 0],
    ["Rs 500 off", 0],
    ["50% 50%", 0],
    ["https://shop.pk/sale?text=50%20off", 0],
    ["", 0]
  ])("%s -> %s", (text, percent) => {
    expect(promisedPercent(text)).toBe(percent);
    expect(adminPercent(text)).toBe(percent);
  });
});

describe("whether it is true", () => {
  it("finds the biggest promise anywhere in a banner", () => {
    const banner = { title: "Eid sale", badge: { text: "-30%" }, slides: [{ text: "Up to 40% off" }, null], width: 50 };
    expect(biggestPromise(banner)).toEqual({ text: "Up to 40% off", percent: 40 });
    expect(biggestPromise({ title: "New season" })).toBeNull();
    expect(findTooBigPromise(banner, 30)).toBe("Up to 40% off");
    expect(findTooBigPromise(banner, 40)).toBe("");
    // A neat price makes 40% into 39%.
    expect(findTooBigPromise(banner, 39)).toBe("");
    expect([findTooBigPromise(banner, 38), findTooBigPromise("1% off", 0)]).toEqual(["Up to 40% off", "1% off"]);
  });

  it("leaves out what shoppers do not see", () => {
    const hidden = { internalName: "40% off banner", badge: { enabled: false, text: "-40%" }, slides: [{ visibility: { enabled: false }, title: "40% off" }], other: { isActive: false, title: "40% off" }, title: "20% off" };
    expect(biggestPromise(hidden)).toEqual({ text: "20% off", percent: 20 });
    expect(findTooBigPromise(hidden, 20)).toBe("");
    expect(biggestPromise({ isActive: false, title: "40% off" })).toBeNull();
  });

  it("explains it in the owner's words", () => {
    expect(offerProblem(40, { products: 20, codes: 0 })).toBe("the biggest discount in your store is 20%");
    expect(offerProblem(40, { products: 20, codes: 25 })).toBe("the biggest discount in your store is 25%, with a code");
    expect(offerProblem(10, { products: 0, codes: 0 })).toBe("nothing in your store is reduced now");
    expect([offerProblem(20, { products: 20, codes: 0 }), offerProblem(10, { products: 0, codes: 10 }), offerProblem(40, null), offerProblem(15, { products: 14, codes: 0 })]).toEqual(["", "", "", ""]);
    expect(offerProblem(1, { products: 0, codes: 0 })).toBe("nothing in your store is reduced now");
  });

  it("counts what shoppers really pay, also for one size", () => {
    expect(biggestDiscount([])).toBe(0);
    expect(biggestDiscount([{ price: 2000, discountPrice: 1600 }, { price: 999, discountPrice: null }])).toBe(20);
    expect(biggestDiscount([{ price: 2000, discountPrice: null, variants: [{ price: 2500, discountPrice: 1250 }, { price: 1000, discountPrice: 100, enabled: false }] }])).toBe(50);
    expect(biggestDiscount([{ price: 100, discountPrice: 120 }, { price: 0, discountPrice: 0 }])).toBe(0);
  });
});
