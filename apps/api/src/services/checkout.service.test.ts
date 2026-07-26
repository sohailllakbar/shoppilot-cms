import { describe, expect, it } from "vitest";
import { calculateDeliveryFee, calculateOrderTotal } from "./checkout.service.js";

describe("calculateDeliveryFee", () => {
  it("charges the base delivery fee when there is no free-delivery threshold", () => {
    expect(calculateDeliveryFee(1000, 200, 0)).toBe(200);
  });

  it("charges the base delivery fee when the subtotal is below the threshold", () => {
    expect(calculateDeliveryFee(4999, 200, 5000)).toBe(200);
  });

  it("waives delivery once the subtotal meets the free-delivery threshold", () => {
    expect(calculateDeliveryFee(5000, 200, 5000)).toBe(0);
  });

  it("waives delivery once the subtotal exceeds the free-delivery threshold", () => {
    expect(calculateDeliveryFee(10000, 200, 5000)).toBe(0);
  });

  it("treats a negative base fee as zero", () => {
    expect(calculateDeliveryFee(0, -50, 0)).toBe(0);
  });

  it("treats a negative threshold as no threshold (always charges the base fee)", () => {
    expect(calculateDeliveryFee(1000000, 200, -5000)).toBe(200);
  });
});

describe("calculateOrderTotal", () => {
  it("sums subtotal and delivery fee, then subtracts the discount", () => {
    expect(calculateOrderTotal(1000, 200, 100)).toBe(1100);
  });

  it("never goes below zero even if the discount exceeds subtotal + delivery", () => {
    expect(calculateOrderTotal(100, 0, 500)).toBe(0);
  });

  it("handles a zero discount", () => {
    expect(calculateOrderTotal(1000, 200, 0)).toBe(1200);
  });
});
