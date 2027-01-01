import { beforeEach, describe, expect, it, vi } from "vitest";

const rules = { current: [] as object[] };
vi.mock("../models/taxRule.model.js", () => ({
  TaxRuleModel: { find: () => ({ select: () => ({ sort: () => ({ lean: () => Promise.resolve(rules.current) }) }) }) }
}));

const { quoteTax } = await import("./tax.service.js");

const rule = (changes: object) => ({
  name: "Sales tax", feeType: "tax", calculationType: "percentage", priceMode: "exclusive", rate: 8.875, fixedAmount: 0, country: "United States", province: "NY",
  appliesTo: "order", customerTypes: [], paymentMethods: [], shippingMethods: [], minOrderAmount: 0, isCompound: false, compoundOn: [], ...changes
});
const quote = (changes: object = {}) =>
  quoteTax({ isEnabled: true, subtotal: 40, discountAmount: 0, shippingFee: 6, country: "United States", isAbroad: false, province: "", city: "", paymentMethod: "bank_transfer", items: [], ...changes });

beforeEach(() => {
  rules.current = [rule({})];
});

describe("a tax for one state", () => {
  it("is announced while nobody knows the state, and is not in the total", async () => {
    const tax = await quote();
    expect([tax.waiting, tax.lines, tax.added]).toEqual([["Sales tax"], [], 0]);
  });

  it("comes on top in that state, and nowhere else", async () => {
    const [home, other] = [await quote({ province: "NY" }), await quote({ province: "NJ" })];
    expect([home.waiting, home.lines.map(({ label, amount }) => [label, amount]), home.added]).toEqual([[], [["Sales tax (8.875%)", 3.55]], 3.55]);
    expect([other.waiting, other.lines, other.added]).toEqual([[], [], 0]);
  });

  it("is the one of the shop at the counter, where nobody gives an address", async () => {
    expect((await quote({ isCounter: true })).added).toBe(3.55);
    // With taxes for two states nobody can say in which of them the shop stands.
    rules.current = [rule({}), rule({ province: "NJ", rate: 6.625 })];
    const counter = await quote({ isCounter: true });
    expect([counter.waiting, counter.added]).toEqual([[], 0]);
  });

  it("says nothing about a parcel to another country", async () => {
    expect((await quote({ country: "Canada", isAbroad: true })).waiting).toEqual([]);
  });

  it("leaves a tax for the whole country as it was", async () => {
    rules.current = [rule({ name: "GST", country: "Pakistan", province: "", rate: 10 })];
    const tax = await quote({ country: "Pakistan" });
    expect([tax.waiting, tax.byRegion, tax.added]).toEqual([[], false, 4]);
  });
});
