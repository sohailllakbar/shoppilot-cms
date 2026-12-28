import { describe, expect, it } from "vitest";
import { paymentState } from "../../../admin/app/payments/paymentText";
import { reasonText, refundWays, returnState, returnStep, wishText } from "../../../admin/app/returns/returnText";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { getDefaultStatusesByRequestType, returnFolders } from "../services/return.service.js";
import { paymentFolders } from "../services/payment.service.js";

const valuesOf = (model: { schema: { path: (name: string) => unknown } }, name: string) => (model.schema.path(name) as { enumValues: string[] }).enumValues;
const request = (requestStatus: string, refundStatus = "pending", returnStatus = "awaiting_item", approvedRefundAmount = 500) => ({ requestStatus, refundStatus, returnStatus, approvedRefundAmount }) as Parameters<typeof returnStep>[0];

describe("a return", () => {
  it("has one next step until it is finished", () => {
    expect(returnStep(request("pending"))).toBe("answer");
    expect(returnStep(request("under_review"))).toBe("answer");
    expect(returnStep(request("approved"))).toBe("arrive");
    expect(returnStep(request("item_received", "approved", "item_received"))).toBe("money");
    expect(returnStep(request("refund_processing", "processing", "restocked"))).toBe("money");
    // Something was missing: nothing comes back, so the money is next.
    expect(returnStep(request("approved", "approved", "not_required"))).toBe("money");
    // An exchange: the parcel is here and no money goes back.
    expect(returnStep(request("item_received", "not_required", "item_received", 0))).toBe("finish");
    for (const done of ["rejected", "refunded", "completed", "cancelled", "closed"]) expect(returnStep(request(done))).toBeNull();
  });

  it("stands in the folder of its next step", () => {
    const all = valuesOf(ReturnRequestModel, "requestStatus");
    expect(Object.values(returnFolders).flat().sort()).toEqual([...all].sort());
    for (const status of returnFolders.open) expect(returnStep(request(status))).toBe("answer");
    for (const status of returnFolders.waiting) expect(returnStep(request(status))).toMatch(/arrive|money|finish/);
    for (const status of returnFolders.finished) expect(returnStep(request(status))).toBeNull();
  });

  it("starts with an answer, whatever it is about, and has words for everything", () => {
    for (const type of valuesOf(ReturnRequestModel, "requestType")) {
      expect(returnStep({ ...request("pending"), ...getDefaultStatusesByRequestType(type) })).toBe("answer");
      if (type !== "other") expect(wishText(type)).not.toBe("Wants something else");
    }
    for (const reason of valuesOf(ReturnRequestModel, "reason")) if (reason !== "other") expect(reasonText(reason), reason).not.toBe("Another reason");
    for (const status of valuesOf(ReturnRequestModel, "requestStatus")) expect(returnState(request(status)).text).toBeTruthy();
    expect(refundWays.map(([value]) => value).sort()).toEqual(valuesOf(ReturnRequestModel, "refundMethod").filter((value) => value && value !== "manual").sort());
  });
});

it("every payment is in one folder and has words", () => {
  const all = valuesOf(PaymentTransactionModel, "paymentStatus");
  expect(Object.values(paymentFolders).flat().sort()).toEqual([...all].sort());
  expect(Object.keys(paymentState).sort()).toEqual([...all].sort());
});
