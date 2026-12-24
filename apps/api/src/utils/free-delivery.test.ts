import { describe, expect, it } from "vitest";
import { fillFreeDelivery } from "./free-delivery.js";

const settings = { freeDeliveryThreshold: 5000, currencySymbol: "Rs" };

describe("fillFreeDelivery", () => {
  it("shows the amount checkout uses, wherever and however the token is written", () => {
    expect(fillFreeDelivery("Free delivery over {free_delivery}", settings)).toBe("Free delivery over Rs 5,000");
    expect(fillFreeDelivery("{ FREE_DELIVERY }! Yes, {free_delivery}", settings)).toBe("Rs 5,000! Yes, Rs 5,000");
    expect(fillFreeDelivery("Over {free_delivery}", { freeDeliveryThreshold: 75, currencySymbol: "$&" })).toBe("Over $& 75");
  });

  it("leaves other messages alone", () => {
    expect(fillFreeDelivery("New collection is live", null)).toBe("New collection is live");
  });

  it("hides the message while free delivery is off", () => {
    expect(fillFreeDelivery("Free delivery over {free_delivery}", { ...settings, freeDeliveryThreshold: 0 })).toBeNull();
    expect(fillFreeDelivery("Free delivery over {free_delivery}", null)).toBeNull();
  });
});
