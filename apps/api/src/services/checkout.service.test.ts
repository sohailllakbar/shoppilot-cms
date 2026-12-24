import { describe, expect, it } from "vitest";
import { didCrossLowStockThreshold } from "../utils/stock.js";
import { calculateDeliveryFee } from "../utils/delivery.js";
import { calculateOrderTotal } from "./checkout.service.js";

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

  // F02: subtotal/deliveryFee/discount are each already-rounded values by
  // the time this runs, but their sum can still land off-cent in binary
  // floating point (0.1 + 0.2 !== 0.3) — the final total must come out
  // clean regardless.
  it("rounds the final total to a clean cent even when the inputs sum imprecisely", () => {
    expect(calculateOrderTotal(19.99, 0.2, 0.1)).toBe(20.09);
  });
});

describe("didCrossLowStockThreshold", () => {
  it("fires the first time stock drops from above the threshold to at-or-below it", () => {
    expect(didCrossLowStockThreshold(6, 2, 5)).toBe(true); // 6 -> 4
  });

  it("does not fire again once stock is already at or below the threshold (no re-crossing)", () => {
    expect(didCrossLowStockThreshold(5, 1, 5)).toBe(false); // 5 -> 4, already at threshold
    expect(didCrossLowStockThreshold(3, 1, 5)).toBe(false); // 3 -> 2, already below threshold
  });

  it("does not fire when stock stays above the threshold", () => {
    expect(didCrossLowStockThreshold(50, 2, 5)).toBe(false); // 50 -> 48
  });

  it("fires when an order exactly lands stock on the threshold", () => {
    expect(didCrossLowStockThreshold(10, 5, 5)).toBe(true); // 10 -> 5
  });

  it("fires when an order wipes out all remaining stock from above the threshold", () => {
    expect(didCrossLowStockThreshold(6, 6, 5)).toBe(true); // 6 -> 0
  });
});
