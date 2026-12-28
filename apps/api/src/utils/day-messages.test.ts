import { describe, expect, it } from "vitest";
import { dayMs, dueMessages, emptyOn, firstDayMessageRules, type Parcel } from "./day-messages.js";

const now = new Date("2027-01-31T10:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * dayMs);
const parcel = (changes: Partial<Parcel> = {}): Parcel => ({ id: "o1", person: "ayesha", deliveredAt: ago(6), items: [{ product: "shirt", quantity: 1 }], written: [], reviewed: [], number: 1, orderedAgain: [], ...changes });
const due = (parcels: Parcel[], more: Partial<Parameters<typeof dueMessages>[0]> = {}) =>
  dueMessages({ parcels, rules: firstDayMessageRules, lasts: new Map([["cream", 30]]), before: new Map(), now, ...more }).map(({ parcel: { id }, kind, products }) => [id, kind, ...products]);

describe("how is it?", () => {
  it("waits some days, and stops asking after two weeks", () => {
    expect(due([parcel({ deliveredAt: ago(4) })])).toEqual([]);
    expect(due([parcel({ deliveredAt: ago(5) })])).toEqual([["o1", "review", "shirt"]]);
    expect(due([parcel({ deliveredAt: ago(19) })])).toHaveLength(1);
    expect(due([parcel({ deliveredAt: ago(20) })])).toEqual([]);
  });

  it("asks once, and only about what they have not reviewed", () => {
    expect(due([parcel({ written: [{ kind: "review" }] })])).toEqual([]);
    expect(due([parcel({ written: [{ kind: "review", isSkipped: true }] })])).toEqual([]);
    expect(due([parcel({ items: [{ product: "shirt", quantity: 1 }, { product: "hat", quantity: 2 }], reviewed: ["shirt"] })])).toEqual([["o1", "review", "hat"]]);
    expect(due([parcel({ reviewed: ["shirt"] })])).toEqual([]);
  });

  it("does not ask somebody every week who buys every week", () => {
    const before = (kind: "review" | "refill", days: number) => ({ before: new Map([["ayesha", [{ kind, at: ago(days) }]]]) });
    expect(due([parcel()], before("review", 30))).toEqual([]);
    expect(due([parcel()], before("review", 61))).toHaveLength(1);
    expect(due([parcel()], before("refill", 30))).toHaveLength(1);
  });
});

describe("nearly empty", () => {
  const cream = (days: number, quantity = 1, changes: Partial<Parcel> = {}) => parcel({ deliveredAt: ago(days), items: [{ product: "cream", quantity }], written: [{ kind: "review" }], ...changes });

  it("comes some days before the last one is empty", () => {
    expect(emptyOn(cream(0, 2), "cream", 30)).toEqual(new Date(now.getTime() + 60 * dayMs));
    expect(due([cream(24)])).toEqual([]);
    expect(due([cream(25)])).toEqual([["o1", "refill", "cream"]]);
    expect(due([cream(25, 2)])).toEqual([]);
    expect(due([cream(55, 2)])).toHaveLength(1);
    expect(due([cream(40)])).toEqual([]);
  });

  it("is quiet when they have ordered it again, or heard about it", () => {
    expect(due([cream(25, 1, { orderedAgain: ["cream"] })])).toEqual([]);
    expect(due([cream(25, 1, { written: [{ kind: "review" }, { kind: "refill", products: ["cream"] }] })])).toEqual([]);
    expect(due([cream(25, 1, { written: [{ kind: "review" }, { kind: "refill", products: ["soap"] }] })])).toHaveLength(1);
  });

  it("waits at least a day, also for something that is gone in three", () => {
    const milk = { lasts: new Map([["cream", 3]]) };
    expect(due([cream(0)], milk)).toEqual([]);
    expect(due([cream(1)], milk)).toHaveLength(1);
  });
});

describe("thank you", () => {
  it("is for every third order", () => {
    expect(due([parcel({ deliveredAt: ago(1), number: 2 })])).toEqual([]);
    expect(due([parcel({ deliveredAt: ago(1), number: 3 })])).toEqual([["o1", "thanks", "shirt"]]);
    expect(due([parcel({ deliveredAt: ago(1), number: 6 })])).toHaveLength(1);
  });

  it("is the only message about that parcel, unless it was left out", () => {
    expect(due([parcel({ deliveredAt: ago(9), number: 3, written: [{ kind: "thanks" }] })])).toEqual([]);
    expect(due([parcel({ deliveredAt: ago(9), number: 3, written: [{ kind: "thanks", isSkipped: true }] })])).toEqual([["o1", "review", "shirt"]]);
    expect(due([parcel({ deliveredAt: ago(9), number: 3, written: [{ kind: "review" }] })])).toEqual([]);
  });
});

describe("one person", () => {
  it("gets one message, the most important one", () => {
    const cream = parcel({ id: "o2", deliveredAt: ago(26), items: [{ product: "cream", quantity: 1 }] });
    expect(due([parcel(), cream])).toEqual([["o2", "refill", "cream"]]);
    expect(due([parcel(), parcel({ id: "o3", deliveredAt: ago(8) })])).toEqual([["o1", "review", "shirt"]]);
  });

  it("has a quiet week after every message", () => {
    expect(due([parcel()], { before: new Map([["ayesha", [{ kind: "refill", at: ago(6) }]]]) })).toEqual([]);
    expect(due([parcel()], { before: new Map([["bilal", [{ kind: "refill", at: ago(6) }]]]) })).toHaveLength(1);
  });

  it("hears nothing when the shop switched it off", () => {
    expect(due([parcel()], { rules: { ...firstDayMessageRules, review: false } })).toEqual([]);
  });
});
