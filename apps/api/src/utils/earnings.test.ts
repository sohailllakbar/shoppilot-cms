import { describe, expect, it } from "vitest";
import { addUp, countsIn, earnedWith, monthBefore, type Piece, type SoldOrder } from "./earnings.js";

const piece = (product: string, price: number, quantity = 1, variantId = ""): Piece => ({ product, variantId, name: product, image: "", quantity, total: price * quantity });
const costs: Record<string, number> = { dress: 600, shoes: 1500, "dress/xl": 700 };
const order = (more: Partial<SoldOrder> = {}): SoldOrder => {
  const items = more.items ?? [piece("dress", 1000, 2)];
  const subtotal = items.reduce((sum, { total }) => sum + total, 0);
  return {
    cameBack: null, isCounter: false, items, subtotal, discount: 0, taxLines: [], refunded: 0, sentBack: [], parcel: 250, presents: 0,
    totalAmount: subtotal - (more.discount ?? 0) + 200,
    costOf: (product, variantId) => costs[`${product}/${variantId}`] ?? costs[product] ?? null,
    ...more
  };
};

describe("what one order leaves", () => {
  it("takes the goods and the parcel off the money of the order", () => {
    expect(earnedWith(order())).toMatchObject({ sales: 2200, fromProducts: 2000, fromDelivery: 200, taxes: 0, goods: 1200, parcel: 250, left: 750, isParcelMissing: false });
  });
  it("knows that a size can cost more", () => {
    expect(earnedWith(order({ items: [piece("dress", 1000, 1, "xl"), piece("dress", 1000, 1, "s")] })).goods).toBe(1300);
  });
  it("shares a discount out over the products", () => {
    const earned = earnedWith(order({ items: [piece("dress", 1000), piece("shoes", 3000)], discount: 400 }));
    expect(earned.lines.map(({ money }) => money)).toEqual([900, 2700]);
    expect(earned).toMatchObject({ sales: 3800, fromProducts: 3600, fromDelivery: 200 });
  });
  it("says when a cost is missing, and does not guess it", () => {
    const earned = earnedWith(order({ items: [piece("scarf", 500)], parcel: null }));
    expect(earned).toMatchObject({ goods: 0, parcel: 0, isParcelMissing: true });
    expect(earned.lines[0]!.isCostMissing).toBe(true);
  });
  it("counts a gift card that the shop gave away as a cost, because no money ever came for it", () => {
    expect(earnedWith(order({ presents: 500 }))).toMatchObject({ sales: 2200, presents: 500, left: 250 });
    expect(earnedWith(order({ presents: 500, refunded: 2200 }))).toMatchObject({ sales: 0, presents: 0 });
    expect(addUp([order({ presents: 500 }), order()], 100)).toMatchObject({ sales: 4400, presents: 500, profit: 900 });
  });
  it("needs no parcel at the counter", () => {
    expect(earnedWith(order({ isCounter: true, parcel: null, totalAmount: 2000 }))).toMatchObject({ parcel: 0, isParcelMissing: false, left: 800 });
  });
  it("passes a tax on, whether it was added or already in the prices, and keeps a fee", () => {
    const line = (amount: number, included: boolean, isTax = true) => ({ amount, included, isTax });
    expect(earnedWith(order({ taxLines: [line(100, false)], totalAmount: 2300 }))).toMatchObject({ sales: 2300, taxes: 100, fromProducts: 2000, fromDelivery: 200, left: 750 });
    expect(earnedWith(order({ taxLines: [line(200, true)] }))).toMatchObject({ sales: 2200, taxes: 200, fromProducts: 1800, fromDelivery: 200, left: 550 });
    expect(earnedWith(order({ taxLines: [line(50, false, false)], totalAmount: 2250 }))).toMatchObject({ taxes: 0, fromDelivery: 250, left: 800 });
  });
  it("counts a free gift as what it cost", () => {
    const earned = earnedWith(order({ items: [piece("shoes", 3000), piece("dress", 0)] }));
    expect(earned.lines[1]).toMatchObject({ money: 0, cost: 600 });
  });
  it("survives an order without any money", () => {
    expect(earnedWith(order({ items: [piece("dress", 1000)], discount: 1000, totalAmount: 0 }))).toMatchObject({ sales: 0, fromProducts: 0, fromDelivery: 0, left: -850 });
  });
});

describe("what comes back", () => {
  const two = { items: [piece("dress", 1000), piece("shoes", 3000)] };
  it("takes the money of a dress off the dress, and puts the dress back on the shelf", () => {
    const earned = earnedWith(order({ ...two, refunded: 1000, sentBack: [{ refunded: 1000, isOnSaleAgain: true, items: [{ product: "dress", variantId: "", quantity: 1 }] }] }));
    expect(earned.lines.map(({ money, cost, gone }) => [Math.round(money), cost, gone])).toEqual([[0, 0, 0], [3000, 1500, 1]]);
    expect(earned).toMatchObject({ sales: 3200, fromProducts: 3000, fromDelivery: 200 });
  });
  it("still counts the cost of a dress that nobody can wear again", () => {
    expect(earnedWith(order({ ...two, refunded: 1000, sentBack: [{ refunded: 1000, isOnSaleAgain: false, items: [{ product: "dress", variantId: "", quantity: 1 }] }] })).goods).toBe(2100);
  });
  it("shares out money that was given back for no special reason", () => {
    const earned = earnedWith(order({ ...two, refunded: 420 }));
    expect(earned.lines.map(({ money }) => Math.round(money))).toEqual([900, 2700]);
    expect(earned).toMatchObject({ sales: 3780, fromProducts: 3600, fromDelivery: 180 });
  });
  it("never takes more off than was given back", () => {
    const wrong = earnedWith(order({ ...two, refunded: 100, sentBack: [{ refunded: 900, isOnSaleAgain: true, items: [{ product: "dress", variantId: "", quantity: 5 }, { product: "hat", variantId: "", quantity: 1 }] }] }));
    expect(wrong).toMatchObject({ sales: 4100, fromProducts: 3900, fromDelivery: 200 });
  });
  it("leaves only the costs of an order that was paid back in full", () => {
    expect(earnedWith(order({ refunded: 2200 }))).toMatchObject({ sales: 0, fromProducts: 0, fromDelivery: 0, goods: 1200, left: -1450 });
  });
  it("pays for a parcel that nobody took, and for goods only when they are ruined", () => {
    expect(earnedWith(order({ cameBack: { isSellable: true }, parcel: 400 }))).toMatchObject({ sales: 0, goods: 0, parcel: 400, left: -400 });
    expect(earnedWith(order({ cameBack: { isSellable: false }, parcel: 400 }))).toMatchObject({ goods: 1200, left: -1600 });
  });
});

describe("a whole month", () => {
  const month = [
    order(),
    order({ items: [piece("dress", 1000), piece("shoes", 3000)], discount: 333.33, totalAmount: 3866.67 }),
    order({ items: [piece("scarf", 500)], parcel: null }),
    order({ cameBack: { isSellable: false }, parcel: 400 }),
    order({ isCounter: true, parcel: null, totalAmount: 2000, refunded: 500 })
  ];
  const report = addUp(month, 1000);
  it("adds up, to the last coin", () => {
    expect(report.sales).toBe(2200 + 3866.67 + 700 + 1500);
    expect(report.fromProducts + report.fromDelivery + report.taxes).toBeCloseTo(report.sales, 6);
    expect(report.products.reduce((sum, { money }) => sum + money, 0)).toBeCloseTo(report.fromProducts, 6);
    expect(report.products.reduce((sum, { cost }) => sum + cost, 0)).toBeCloseTo(report.goods, 6);
    expect(report.sales - report.taxes - report.goods - report.parcels - report.cameBack - report.other).toBeCloseTo(report.profit, 6);
  });
  it("is the same as its orders one by one", () => {
    expect(month.map(earnedWith).reduce((sum, { left }) => sum + left, 0) - 1000).toBeCloseTo(report.profit, 1);
  });
  it("counts parcels, and what nobody wrote down", () => {
    expect(report.count).toEqual({ arrived: 4, parcels: 3, cameBack: 1, withoutParcelCost: 1 });
    expect(report.cameBack).toBe(1600);
    expect(report.products.find(({ product }) => product === "scarf")).toMatchObject({ pieces: 1, isCostMissing: true });
    expect(report.products.find(({ product }) => product === "dress")).toMatchObject({ pieces: 5, isCostMissing: false });
  });
  it("starts with what earns most", () => {
    const left = report.products.map((row) => row.left);
    expect(left).toEqual([...left].sort((a, b) => b - a));
  });
  it("is empty without orders", () => {
    expect(addUp([], 0)).toMatchObject({ sales: 0, profit: 0, products: [] });
  });
});

describe("costs of a month", () => {
  it("counts rent in each month until it ends, and one advert once", () => {
    const rent = { month: "2026-11", isMonthly: true, lastMonth: "2027-01", amount: 1 };
    expect(["2026-10", "2026-11", "2026-12", "2027-01", "2027-02"].map((month) => countsIn(month)(rent))).toEqual([false, true, true, true, false]);
    expect(countsIn("2030-01")({ ...rent, lastMonth: "" })).toBe(true);
    expect(["2026-11", "2026-12"].map((month) => countsIn(month)({ ...rent, isMonthly: false }))).toEqual([true, false]);
  });
  it("knows the month before January", () => {
    expect([monthBefore("2027-01"), monthBefore("2026-12"), monthBefore("2026-10")]).toEqual(["2026-12", "2026-11", "2026-09"]);
  });
});
