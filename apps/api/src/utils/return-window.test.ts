import { describe, expect, it } from "vitest";
import { refundFor, returnDeadline } from "./return-window.js";

describe("asking for a return", () => {
  const at = (date: string) => new Date(`${date}T10:00:00Z`);
  const order = { status: "delivered", statusHistory: [{ status: "delivered", at: at("2026-12-01") }] };

  it("counts the days from the latest delivery", () => {
    expect(returnDeadline(order, 7)).toEqual(at("2026-12-08"));
    const again = [...order.statusHistory, { status: "shipped", at: at("2026-12-02") }, { status: "delivered", at: at("2026-12-05") }];
    expect(returnDeadline({ ...order, statusHistory: again }, 7)).toEqual(at("2026-12-12"));
  });

  it("is closed when the shop takes none, before delivery, and when the day is unknown", () => {
    expect(returnDeadline(order, 0)).toBeNull();
    expect(returnDeadline({ ...order, status: "shipped" }, 7)).toBeNull();
    expect(returnDeadline({ status: "delivered", statusHistory: [] }, 7)).toBeNull();
    expect(returnDeadline({ status: "delivered" }, 7)).toBeNull();
  });

  it("gives back what was paid, not the price before the coupon", () => {
    expect(refundFor({ subtotal: 10000, totalAmount: 10200, deliveryFee: 200 }, { price: 4000, quantity: 2 })).toBe(8000);
    expect(refundFor({ subtotal: 10000, totalAmount: 9200, deliveryFee: 200 }, { price: 4000, quantity: 1 })).toBe(3600);
    expect(refundFor({ subtotal: 10000, totalAmount: 10800, deliveryFee: 200 }, { price: 1000, quantity: 1 })).toBe(1060);
    expect(refundFor({ subtotal: 0, totalAmount: 0, deliveryFee: 0 }, { price: 0, quantity: 1 })).toBe(0);
  });
});
