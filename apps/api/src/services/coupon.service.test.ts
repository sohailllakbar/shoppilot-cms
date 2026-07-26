import { describe, expect, it } from "vitest";
import { calculateDiscount, getCouponStatus } from "./coupon.service.js";
import type { Coupon } from "../models/coupon.model.js";

const buildCoupon = (overrides: Partial<Coupon>): Coupon => ({
  code: "TEST",
  title: "Test coupon",
  discountType: "percentage",
  discountValue: 10,
  minimumOrderAmount: 0,
  maximumDiscountAmount: null,
  usageLimit: null,
  usedCount: 0,
  startDate: null,
  endDate: null,
  isActive: true,
  ...overrides
} as unknown as Coupon);

describe("calculateDiscount", () => {
  it("calculates a percentage discount", () => {
    const coupon = buildCoupon({ discountType: "percentage", discountValue: 10 });
    const result = calculateDiscount(coupon, 1000);
    expect(result.discountAmount).toBe(100);
    expect(result.finalAmount).toBe(900);
  });

  it("calculates a fixed discount", () => {
    const coupon = buildCoupon({ discountType: "fixed", discountValue: 150 });
    const result = calculateDiscount(coupon, 1000);
    expect(result.discountAmount).toBe(150);
    expect(result.finalAmount).toBe(850);
  });

  it("caps a percentage discount at maximumDiscountAmount", () => {
    const coupon = buildCoupon({ discountType: "percentage", discountValue: 50, maximumDiscountAmount: 100 });
    const result = calculateDiscount(coupon, 1000);
    expect(result.discountAmount).toBe(100);
    expect(result.finalAmount).toBe(900);
  });

  it("never discounts more than the order amount", () => {
    const coupon = buildCoupon({ discountType: "fixed", discountValue: 5000 });
    const result = calculateDiscount(coupon, 1000);
    expect(result.discountAmount).toBe(1000);
    expect(result.finalAmount).toBe(0);
  });
});

describe("getCouponStatus", () => {
  const base = {
    isActive: true,
    startDate: null,
    endDate: null,
    usageLimit: null,
    usedCount: 0
  };

  it("is inactive when isActive is false", () => {
    expect(getCouponStatus({ ...base, isActive: false })).toBe("inactive");
  });

  it("is scheduled when startDate is in the future", () => {
    const future = new Date(Date.now() + 1000 * 60 * 60);
    expect(getCouponStatus({ ...base, startDate: future })).toBe("scheduled");
  });

  it("is expired when endDate is in the past", () => {
    const past = new Date(Date.now() - 1000 * 60 * 60);
    expect(getCouponStatus({ ...base, endDate: past })).toBe("expired");
  });

  it("is usedUp when usedCount reaches usageLimit", () => {
    expect(getCouponStatus({ ...base, usageLimit: 5, usedCount: 5 })).toBe("usedUp");
  });

  it("is active when none of the above apply", () => {
    expect(getCouponStatus(base)).toBe("active");
  });
});
