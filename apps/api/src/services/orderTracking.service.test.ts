import { describe, expect, it } from "vitest";
import { requestReturnSchema, updateOrderStatusSchema } from "../validations/order.validation.js";
import { isSamePhone } from "../utils/phone-search.js";
import { readOrderCode } from "./orderTracking.service.js";

describe("finding an order to track", () => {
  it("reads the order number however it is typed", () => {
    for (const typed of ["ORD-ABC123", "ord abc123", "#ABC123", " abc 123 ", "#ORD-abc123"]) expect(readOrderCode(typed)).toBe("abc123");
    for (const typed of ["", "ORD-", "ORD-ABC12", "ORD-ABC1234", "ORD-ABC12G", ".*"]) expect(readOrderCode(typed)).toBeNull();
  });

  it("matches the same phone in every common way of writing it", () => {
    expect(isSamePhone("0300 1234567", "+92 300-1234567")).toBe(true);
    expect(isSamePhone("0300 1234567", "0300 1234568")).toBe(false);
  });

  it("never matches a phone that is too short to prove anything", () => {
    expect(isSamePhone("0300", "0300")).toBe(false);
    expect(isSamePhone("", "")).toBe(false);
    expect(isSamePhone("0300 1234567", "567")).toBe(false);
  });
});

describe("asking for a return", () => {
  const body = { orderNumber: "ORD-ABC123", phone: "0300 1234567", requestType: "return", reason: "size_issue", items: [{ index: 0, quantity: 1 }] };
  const read = (change: object) => requestReturnSchema.safeParse({ body: { ...body, ...change } });

  it("needs an item, a known reason and, for an exchange, what to send instead", () => {
    expect(read({}).success).toBe(true);
    expect(read({ requestType: "exchange", details: "Size L" }).success).toBe(true);
    for (const change of [{ requestType: "exchange", details: " " }, { items: [] }, { items: [{ index: 0, quantity: 0 }] }, { reason: "payment_issue" }, { requestType: "partial_refund" }]) {
      expect(read(change).success).toBe(false);
    }
  });

  it("does not count one item twice", () => {
    expect(read({ items: [{ index: 0, quantity: 1 }, { index: 0, quantity: 1 }] }).success).toBe(false);
  });

  it("drops an amount the shopper made up", () => {
    expect(read({ requestedRefundAmount: 99999 }).data?.body).not.toHaveProperty("requestedRefundAmount");
  });
});

describe("saving a courier", () => {
  const isValid = (url: string) => updateOrderStatusSchema.safeParse({ params: { id: "65f000000000000000abc123" }, body: { status: "shipped", tracking: { url } } }).success;

  it("accepts only ordinary web links, because customers click them", () => {
    expect(isValid("https://courier.example.com/track?no=1")).toBe(true);
    expect(isValid("")).toBe(true);
    for (const url of ["javascript:alert(1)", "courier.example.com", "data:text/html,x", "https://"]) expect(isValid(url)).toBe(false);
  });
});
