import { describe, expect, it } from "vitest";
import { availablePaymentMethods } from "./payment-methods.js";

describe("availablePaymentMethods", () => {
  it("offers cash on delivery until it is switched off", () => {
    expect(availablePaymentMethods(null)).toEqual(["cash_on_delivery"]);
    expect(availablePaymentMethods({ cashOnDeliveryEnabled: false })).toEqual([]);
  });

  it("offers bank transfer only when customers can be told where to pay", () => {
    expect(availablePaymentMethods({ bankTransferEnabled: true, bankTransferDetails: "  " })).toEqual(["cash_on_delivery"]);
    expect(availablePaymentMethods({ bankTransferEnabled: false, bankTransferDetails: "Test Bank 123" })).toEqual(["cash_on_delivery"]);
    expect(availablePaymentMethods({ cashOnDeliveryEnabled: false, bankTransferEnabled: true, bankTransferDetails: "Test Bank 123" })).toEqual(["bank_transfer"]);
  });

  it("never offers card, even for a store that switched it on before", () => {
    const settings = { cashOnDeliveryEnabled: true, onlinePaymentEnabled: true };
    expect(availablePaymentMethods(settings)).toEqual(["cash_on_delivery"]);
  });
});
