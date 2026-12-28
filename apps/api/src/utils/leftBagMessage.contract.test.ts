import { describe, expect, it } from "vitest";
import { leftBagMessage, leftItemsText } from "../../../admin/app/left-bags/message";
import { whatsappLink } from "../../../../packages/shared/src";

const dress = { name: "Lawn Suit", quantity: 1, selectedOptions: [{ valueLabel: "M" }, { valueLabel: "Black" }] };

describe("the message about a bag that was left behind", () => {
  it("names the first product and counts the pieces of the others", () => {
    expect(leftItemsText([dress])).toBe("Lawn Suit (M, Black)");
    expect(leftItemsText([dress, { name: "Scarf", quantity: 2 }])).toBe("Lawn Suit (M, Black) and 2 more");
    expect(leftItemsText([{ name: "Scarf", quantity: 3 }])).toBe("Scarf and 2 more");
  });

  it("is kind, short, and has the link and the code", () => {
    const parts = { customerName: "Sana Khan", storeName: "Demo Boutique", items: [dress], link: "https://shop.example/cart?bag=abc" };
    expect(leftBagMessage(parts)).toBe("Hello Sana, this is Demo Boutique. You left something in your bag: Lawn Suit (M, Black).\n\nIt is still there for you: https://shop.example/cart?bag=abc\n\nDo you have a question about it? Just write back.");
    expect(leftBagMessage({ ...parts, customerName: " ", code: { code: "EID10", off: "10%" } })).toMatch(/^Hello there,[\s\S]*With the code EID10 you get 10% off\./);
  });

  it("survives the way to WhatsApp", () => {
    const text = leftBagMessage({ customerName: "Sana", storeName: "Bags & More", items: [dress], link: "https://shop.example/cart?bag=a_b-c" });
    expect(new URL(whatsappLink("0300 7654321", { currency: "PKR", text })).searchParams.get("text")).toBe(text);
  });
});
