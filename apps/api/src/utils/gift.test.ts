import { describe, expect, it } from "vitest";
import { readGift } from "./gift.js";
import { refundFor } from "./return-window.js";

const shop = { giftsEnabled: true, giftWrapEnabled: true, giftWrapPrice: 200 };

describe("a gift", () => {
  it("is only there when the shopper asks and the shop offers it", () => {
    expect(readGift(shop, null)).toBeNull();
    expect(readGift({ ...shop, giftsEnabled: false }, { wrap: true, message: "Hi" })).toBeNull();
    expect(readGift(shop, {})).toEqual({ isWrapped: false, message: "", price: 0 });
  });

  it("costs what the shop says, and nothing without wrapping", () => {
    expect(readGift(shop, { wrap: true })).toMatchObject({ isWrapped: true, price: 200 });
    expect(readGift(shop, { wrap: false, message: "Hi" })).toMatchObject({ isWrapped: false, price: 0 });
    expect(readGift({ ...shop, giftWrapEnabled: false }, { wrap: true })).toMatchObject({ isWrapped: false, price: 0 });
    expect(readGift({ ...shop, giftWrapPrice: 0 }, { wrap: true })).toMatchObject({ isWrapped: true, price: 0 });
  });

  it("keeps the shopper's own lines, and nothing that cannot be seen", () => {
    expect(readGift(shop, { message: "  Dear Ammi,\r\n\r\n\r\n\r\nhappy   birthday! \u202Eeno\u0007 " })?.message).toBe("Dear Ammi,\n\nhappy birthday! eno");
    expect(readGift(shop, { message: "سالگرہ مبارک 🎂" })?.message).toBe("سالگرہ مبارک 🎂");
  });

  it("does not pay the wrapping back with a returned item", () => {
    const order = { subtotal: 2000, deliveryFee: 150, totalAmount: 2350, gift: { price: 200 } };
    expect(refundFor(order, { price: 1000, quantity: 1 })).toBe(1000);
    expect(refundFor({ ...order, gift: null, totalAmount: 2150 }, { price: 2000, quantity: 1 })).toBe(2000);
  });
});
