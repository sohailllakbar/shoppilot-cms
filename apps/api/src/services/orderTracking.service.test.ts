import { describe, expect, it } from "vitest";
import { updateOrderStatusSchema } from "../validations/order.validation.js";
import { isSamePhone, readOrderCode } from "./orderTracking.service.js";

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

describe("saving a courier", () => {
  const isValid = (url: string) => updateOrderStatusSchema.safeParse({ params: { id: "65f000000000000000abc123" }, body: { status: "shipped", tracking: { url } } }).success;

  it("accepts only ordinary web links, because customers click them", () => {
    expect(isValid("https://courier.example.com/track?no=1")).toBe(true);
    expect(isValid("")).toBe(true);
    for (const url of ["javascript:alert(1)", "courier.example.com", "data:text/html,x", "https://"]) expect(isValid(url)).toBe(false);
  });
});
