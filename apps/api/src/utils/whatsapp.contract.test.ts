import { describe, expect, it } from "vitest";
import { advanceMessage, orderWhatsappMessage } from "../../../admin/app/orders/whatsappMessage";
import type { Order } from "../../../admin/app/orders/types";
import { whatsappLink, whatsappNumber } from "../../../../packages/shared/src/whatsapp";

describe("WhatsApp links", () => {
  it("adds the country code to a number written the local way", () => {
    for (const typed of ["0300 1234567", "0300-1234567", "3001234567", "+92 300 1234567", "0092 300 1234567", "923001234567", "+92 (0)300 1234567"]) {
      expect(whatsappNumber(typed, "PKR")).toBe("923001234567");
    }
    expect(whatsappNumber("050 123 4567", "AED")).toBe("971501234567");
    expect(whatsappNumber("+44 7700 900123", "PKR")).toBe("447700900123");
  });

  it("gives nothing rather than a link that cannot work", () => {
    for (const typed of ["", null, undefined, "call me", "12345", "javascript:alert(1)", "https://example.com/923001234567"]) {
      expect(whatsappLink(typed, { currency: "PKR", text: "Hi" })).toBe("");
    }
    expect(whatsappLink("0300 1234567", { currency: "XYZ" })).toBe("");
  });

  it("understands pasted WhatsApp links", () => {
    expect(whatsappLink("https://wa.me/923001234567", { text: "Is this & that ok?" })).toBe("https://wa.me/923001234567?text=Is%20this%20%26%20that%20ok%3F");
    expect(whatsappLink("wa.me/923001234567")).toBe("https://wa.me/923001234567");
    expect(whatsappLink("https://api.whatsapp.com/send?phone=923001234567")).toBe("https://wa.me/923001234567");
    expect(whatsappLink("https://chat.whatsapp.com/AbCd", { text: "Hi" })).toBe("https://chat.whatsapp.com/AbCd");
  });
});

describe("messages about an order", () => {
  const order = {
    customerName: "Sample Buyer",
    shippingAddress: "1 Test Street, Lahore",
    items: [{ product: "p", name: "Lawn Suit", image: "", price: 4590, quantity: 2, total: 9180, selectedOptions: [{ optionId: "s", optionLabel: "Size", valueId: "m", valueLabel: "M" }] }],
    totalAmount: 9380,
    paymentMethod: "cash_on_delivery",
    paymentStatus: "unpaid",
    status: "pending"
  } as unknown as Order;
  const write = (change: Partial<Order>) => orderWhatsappMessage({ ...order, ...change }, { storeName: "Demo", orderNumber: "ORD-1", formatMoney: (value) => `Rs ${value}` });

  it("asks the customer to confirm a new order", () => {
    expect(write({})).toBe("Hello Sample, this is Demo. Thank you for your order ORD-1.\n\n2 × Lawn Suit (M)\nTotal: Rs 9380 (cash on delivery)\nAddress: 1 Test Street, Lahore\n\nPlease reply YES to confirm your order.");
  });

  it("says that a name is an engraving, and not a colour", () => {
    const [item] = order.items;
    const items = [{ ...item!, selectedOptions: [...item!.selectedOptions!, { optionId: "own.text", optionLabel: "Engraving", valueId: "x", valueLabel: "Ali" }] }];
    expect(write({ items })).toContain("Lawn Suit (M, Engraving: Ali)");
  });

  it("gives the courier, and asks for cash only when it is still owed", () => {
    const tracking = { courier: "TCS", number: "123", url: "" };
    expect(write({ status: "shipped", tracking })).toBe("Hello Sample, this is Demo. Your order ORD-1 is on its way with TCS.\nTracking number: 123\nPlease keep Rs 9380 ready for the rider.");
    expect(write({ status: "shipped", paymentStatus: "paid" })).not.toContain("ready for the rider");
    expect(write({ status: "shipped", paidSoFar: 1000 })).toContain("Please keep Rs 8380 ready for the rider.");
  });

  it("asks what was wrong when a parcel came back, and blames nobody", () => {
    expect(write({ status: "cancelled", cameBack: { at: "", reason: "refused", isSellable: true } })).toBe("Hello Sample, this is Demo. The parcel with your order ORD-1 came back to us. Was something wrong? If you still want it, please reply here, and we send it again.");
  });

  it("asks for a part in advance, and says what is left for the door", () => {
    const context = { storeName: "Demo", orderNumber: "ORD-1", formatMoney: (value: number) => `Rs ${value}`, link: "https://demo.example/track" };
    expect(advanceMessage(order, { ...context, bankDetails: "Bank, 123" }, 500)).toBe("Hello Sample, this is Demo. Thank you for your order ORD-1.\n\nBefore we send it, we ask for Rs 500 in advance. The rest, Rs 8880, you pay when it arrives.\n\nPlease send it to:\nBank, 123\n\nWrite ORD-1 with it. When it is sent, please write the number of the transfer here: https://demo.example/track");
    expect(advanceMessage(order, context, 500)).toMatch(/Please reply here, and we tell you how\.$/);
  });
});
