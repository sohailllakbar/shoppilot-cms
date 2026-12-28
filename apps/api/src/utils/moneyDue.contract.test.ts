import { describe, expect, it } from "vitest";
import { moneyDue } from "../../../admin/app/orders/print/moneyDue";

describe("the money box on a packing slip", () => {
  const order = { status: "confirmed", paymentStatus: "unpaid", paymentMethod: "cash_on_delivery", totalAmount: 4790 } as const;

  it("asks for cash only on an unpaid cash order", () => {
    expect(moneyDue(order).collect).toBe(4790);
    expect(moneyDue({ ...order, paymentStatus: "failed" }).collect).toBe(4790);
    expect(moneyDue({ ...order, paymentStatus: "paid" })).toMatchObject({ collect: null, warning: false });
  });

  it("takes off what was paid in advance", () => {
    expect(moneyDue({ ...order, paidSoFar: 500 }).collect).toBe(4290);
    expect(moneyDue({ ...order, totalAmount: 99.9, paidSoFar: 33.3 }).collect).toBe(66.6);
  });

  it("warns before a parcel leaves that should not", () => {
    for (const change of [{ status: "cancelled" }, { paymentStatus: "refunded" }, { paymentMethod: "bank_transfer" }] as const) {
      expect(moneyDue({ ...order, ...change })).toMatchObject({ collect: null, warning: true });
    }
  });
});
