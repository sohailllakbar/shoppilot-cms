import { describe, expect, it } from "vitest";
import { comeBackReason, nextStep, paymentText, road, stateName, statusName, when } from "../../../admin/app/orders/steps";
import type { Order, OrderStatus } from "../../../admin/app/orders/types";
import { comeBackReasons, orderStatuses } from "../models/order.model.js";
import { outstandingOrderFilter } from "../services/order.service.js";
import { updateOrderStatusSchema } from "../validations/order.validation.js";

const order = (status: OrderStatus, more: Partial<Order> = {}) => ({ _id: "a".repeat(24), status, paymentStatus: "unpaid", paymentMethod: "cash_on_delivery", ...more }) as Order;

describe("the next step of an order", () => {
  it("leads from a new order to the money, one button at a time", () => {
    const walked: string[] = [];
    let now = order("pending");
    for (let step = nextStep(now); step; step = nextStep(now)) {
      walked.push(step.button);
      if (step.to === "paid") now = { ...now, paymentStatus: "paid" };
      else {
        expect(updateOrderStatusSchema.safeParse({ params: { id: now._id }, body: { status: step.to } }).success).toBe(true);
        now = { ...now, status: step.to };
      }
    }
    expect(walked).toEqual(["Confirm", "Packed", "Sent", "Delivered", "Money received"]);
  });

  it("knows every status of the API, and has a word for it", () => {
    expect([...road, "cancelled"].sort()).toEqual([...orderStatuses].sort());
    expect(Object.keys(statusName).sort()).toEqual([...orderStatuses].sort());
  });

  it("asks nothing more of a finished or cancelled order", () => {
    expect([nextStep(order("cancelled")), nextStep(order("delivered", { paymentStatus: "paid" })), nextStep(order("delivered", { paymentStatus: "refunded" }))]).toEqual([null, null, null]);
    // The same orders that the API counts as money to collect.
    expect(outstandingOrderFilter.paymentStatus.$in).toEqual(["unpaid", "failed"]);
    expect(nextStep(order("delivered", { paymentStatus: "failed" }))?.to).toBe("paid");
  });
});

describe("the words for the money", () => {
  it("says cash is missing only when the parcel has arrived", () => {
    expect(paymentText(order("shipped")).text).toBe("Cash on delivery");
    expect(paymentText(order("delivered")).text).toBe("Cash not received yet");
    expect(paymentText(order("pending", { paymentMethod: "bank_transfer" })).text).toBe("Not paid yet");
    expect(paymentText(order("cancelled")).text).toBe("Not paid");
    expect(paymentText(order("pending", { saysPaid: { at: "", amount: 1, reference: "1", payTo: "", state: "waiting" } })).text).toBe("Says it is paid");
    expect(paymentText(order("shipped", { paidSoFar: 500 })).text).toBe("A part is paid");
    expect(paymentText(order("delivered", { paidSoFar: 500 })).text).toBe("The rest is not here yet");
    expect(paymentText(order("delivered", { paidSoFar: 2200, paymentStatus: "paid" })).text).toBe("Paid");
  });
});

it("says why a parcel came back, for each reason of the API", () => {
  expect(Object.keys(comeBackReason)).toEqual([...comeBackReasons]);
  expect(stateName(order("cancelled", { cameBack: { at: "2026-01-01", reason: "refused", isSellable: true } }))).toBe("Came back");
  expect(stateName(order("cancelled"))).toBe("Cancelled");
});

it("says today and yesterday, and the year only when it is another one", () => {
  const now = new Date(2026, 0, 2, 12);
  expect(when(new Date(2026, 0, 2, 9, 5).toISOString(), now)).toBe("Today, 09:05");
  expect(when(new Date(2026, 0, 1, 23, 59).toISOString(), now)).toBe("Yesterday, 23:59");
  expect(when(new Date(2025, 11, 31, 8).toISOString(), now)).toBe("31 Dec 2025, 08:00");
  expect(when("no date", now)).toBe("");
});
