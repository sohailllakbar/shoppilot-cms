import { describe, expect, it } from "vitest";
import { wrongFreeDeliveryAmount } from "../../../admin/app/announcement-bar/freeDelivery";
import { promisesWrongDelivery } from "../utils/free-delivery.js";

// The setup checklist (API) and the Announcement Bar page (admin) must call the same messages wrong.
describe("free delivery promise", () => {
  it.each([
    ["Free delivery on orders over Rs. 3000", true],
    ["Free shipping over 3,000 PKR", true],
    ["Free home delivery from 2500 rupees today", true],
    ["Free delivery over Rs 5,000", false],
    ["Free delivery this week, 20% off", false],
    ["Sale: Rs 3000 off", false]
  ])("%s -> %s", (text, wrong) => {
    expect(promisesWrongDelivery(text, 5000)).toBe(wrong);
    expect(wrongFreeDeliveryAmount(text, { freeDeliveryThreshold: 5000, currencySymbol: "Rs" }) !== null).toBe(wrong);
  });
});
