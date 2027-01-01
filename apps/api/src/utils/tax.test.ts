import { describe, expect, it } from "vitest";
import { calculateTax, type TaxInput, type TaxRuleLike } from "./tax.js";

const rule = (changes: Partial<TaxRuleLike> = {}): TaxRuleLike => ({
  name: "GST", feeType: "tax", calculationType: "percentage", priceMode: "exclusive", rate: 10, fixedAmount: 0, appliesTo: "order",
  customerTypes: [], paymentMethods: [], shippingMethods: [], minOrderAmount: 0, isCompound: false, compoundOn: [], ...changes
});
const input = (changes: Partial<TaxInput> = {}): TaxInput => ({ subtotal: 5000, discountAmount: 1000, shippingFee: 200, customerType: "registered", items: [], ...changes });

describe("calculateTax", () => {
  it("adds tax on what the customer pays after the discount", () => {
    expect(calculateTax([rule()], input())).toMatchObject({ added: 400, lines: [{ label: "GST (10%)", amount: 400, included: false }] });
  });

  it("never adds tax that is already in the price", () => {
    const result = calculateTax([rule({ rate: 25, priceMode: "inclusive" })], input());
    expect(result).toMatchObject({ added: 0, includedTax: 800, lines: [{ amount: 800, included: true }] });
  });

  it("charges a cash on delivery fee only for cash on delivery", () => {
    const fee = rule({ name: "Cash handling", feeType: "fee", calculationType: "fixed", fixedAmount: 50, paymentMethods: ["cod"] });
    expect(calculateTax([fee], input({ paymentMethod: "cod" }))).toMatchObject({ totalFees: 50, lines: [{ label: "Cash handling", amount: 50 }] });
    expect(calculateTax([fee], input({ paymentMethod: "bank_transfer" })).lines).toEqual([]);
    expect(calculateTax([fee], input()).lines).toEqual([]);
  });

  it("keeps a city rule in its city, and a province rule away from everybody else", () => {
    const city = rule({ country: "pakistan", province: "sindh", city: "karachi" });
    expect(calculateTax([city], input({ city: " Karachi" })).added).toBe(400);
    expect(calculateTax([city], input({ city: "Lahore" })).added).toBe(0);
    expect(calculateTax([city], input({ city: "Karachi", country: "India" })).added).toBe(0);
    expect(calculateTax([rule({ province: "sindh" })], input({ city: "Karachi" })).added).toBe(0);
    expect(calculateTax([rule({ province: "sindh" })], input({ province: "Sindh" })).added).toBe(400);
  });

  it("follows the country that the parcel goes to", () => {
    const abroad = { country: "United Kingdom", isAbroad: true };
    const atHome = rule({ country: "pakistan" });
    expect([calculateTax([atHome], input({ country: "Pakistan" })).added, calculateTax([atHome], input(abroad)).added]).toEqual([400, 0]);
    expect([calculateTax([rule({ country: "uk" })], input(abroad)).added, calculateTax([rule({ country: "uk" })], input({ country: "Pakistan" })).added]).toEqual([400, 0]);
    expect(calculateTax([rule()], input(abroad)).added).toBe(400);
    // There is a London in Canada too.
    expect(calculateTax([rule({ city: "london" })], input({ country: "Canada", isAbroad: true, city: "London" })).added).toBe(0);
  });

  it("taxes delivery only when there is a delivery fee", () => {
    const onDelivery = rule({ appliesTo: "shipping" });
    expect(calculateTax([onDelivery], input()).added).toBe(20);
    expect(calculateTax([onDelivery], input({ shippingFee: 0 })).lines).toEqual([]);
  });

  it("taxes only the chosen products, less their share of the discount", () => {
    const items = [{ productId: "a", categoryId: "x", price: 2500, quantity: 1 }, { productId: "b", categoryId: "y", price: 1250, quantity: 2 }];
    expect(calculateTax([rule({ appliesTo: "specific_products", productIds: ["a"] })], input({ items })).added).toBe(200);
    expect(calculateTax([rule({ appliesTo: "categories", productCategories: ["z"] })], input({ items })).added).toBe(0);
    // A rule for chosen products with none chosen must not tax the whole order.
    expect(calculateTax([rule({ appliesTo: "specific_products", productIds: [] })], input({ items })).added).toBe(0);
  });

  it("can charge a second tax on top of the first, and respects order limits", () => {
    expect(calculateTax([rule(), rule({ isCompound: true, compoundOn: ["previous_taxes"] })], input()).added).toBe(840);
    expect(calculateTax([rule({ minOrderAmount: 4001 })], input()).added).toBe(0);
    expect(calculateTax([rule({ maxOrderAmount: 3999 })], input()).added).toBe(0);
  });
});
