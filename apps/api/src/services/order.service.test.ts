import { describe, expect, it } from "vitest";
import { buildOrderFilter, stockEffect } from "./order.service.js";

describe("stockEffect", () => {
  it("returns stock when an order is cancelled from any other status", () => {
    for (const status of ["pending", "confirmed", "processing", "shipped", "delivered"]) {
      expect(stockEffect({ status, stockReturned: false }, "cancelled")).toBe("return");
    }
  });

  it("never returns the same stock twice", () => {
    expect(stockEffect({ status: "cancelled", stockReturned: true }, "cancelled")).toBe("none");
    expect(stockEffect({ status: "pending", stockReturned: true }, "cancelled")).toBe("none");
  });

  it("takes stock again when a cancelled order is brought back", () => {
    expect(stockEffect({ status: "cancelled", stockReturned: true }, "confirmed")).toBe("reserve");
  });

  it("leaves stock alone for orders cancelled before stock was returned automatically", () => {
    expect(stockEffect({ status: "cancelled" }, "pending")).toBe("none");
  });

  it("does nothing for ordinary progress", () => {
    expect(stockEffect({ status: "pending", stockReturned: false }, "shipped")).toBe("none");
  });
});

describe("buildOrderFilter", () => {
  it("counts only orders that can still be paid as outstanding", () => {
    expect(buildOrderFilter({ payment: "outstanding" })).toEqual({
      $and: [{ status: { $ne: "cancelled" }, paymentStatus: { $in: ["unpaid", "failed"] }, source: { $ne: "test" } }]
    });
  });

  it("combines payment with a status instead of replacing it", () => {
    const filter = buildOrderFilter({ payment: "outstanding", status: "delivered" });
    expect(filter.status).toBe("delivered");
    expect(filter.$and).toHaveLength(1);
    expect(buildOrderFilter({ payment: "paid", status: "shipped" })).toEqual({ status: "shipped", paymentStatus: "paid" });
  });
});
