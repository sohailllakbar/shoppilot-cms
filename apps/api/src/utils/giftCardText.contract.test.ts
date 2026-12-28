import { describe, expect, it } from "vitest";
import { cardState, giftCardMessage, moveText } from "../../../admin/app/gift-cards/cardText";
import { cardMoney, cardsOf, moneyIn, toCollect } from "../../../admin/app/orders/steps";
import type { Order } from "../../../admin/app/orders/types";
import { orderWhatsappMessage, takenOrderMessage } from "../../../admin/app/orders/whatsappMessage";

const formatMoney = (value: number) => `Rs ${value.toLocaleString("en-US")}`;
const line = (card: string, amount: number, why: "paid" | "cancelled" | "returned") => ({ card, end: card.slice(-4), amount, why });

describe("what the shop reads about a gift card", () => {
  const card = { state: "open" as const, left: 500, amount: 500, validUntil: null };
  const day = (value: string) => value.slice(0, 10);

  it("says whether somebody can still pay with it", () => {
    expect(cardState(card, day).text).toBe("Nothing spent yet");
    expect(cardState({ ...card, left: 100 }, day).text).toBe("Partly spent");
    expect(cardState({ ...card, validUntil: "2027-12-31T18:59:59.999Z" }, day).text).toBe("Until 2027-12-31");
    expect(cardState({ ...card, state: "expired", validUntil: "2026-01-31T18:59:59.999Z" }, day).text).toBe("Ended on 2026-01-31");
    expect(cardState({ ...card, state: "empty", left: 0 }, day).text).toBe("All spent");
    expect(cardState({ ...card, state: "stopped" }, day).text).toBe("Stopped");
  });

  it("says why money moved, also when there was no order", () => {
    expect([moveText({ kind: "used", amount: -5, order: "a" }), moveText({ kind: "back", amount: 5, order: null }), moveText({ kind: "less", amount: -5 })]).toEqual(["Paid for", "Came back", "You took something off"]);
  });

  it("writes the message that brings the card", () => {
    const about = { storeName: "Noor", formatMoney, language: "en" as const, link: "https://noor.example/gift-card#GC-7K2M-9XQP-4HTR", until: "31 December 2027" };
    const sold = { name: "Fatima Noor", kind: "sold" as const, left: 10000, message: "Happy birthday!", code: "GC-7K2M-9XQP-4HTR" };
    expect(giftCardMessage(sold, about)).toBe(
      "Hello Fatima, this is Noor. Here is a gift card for you, with Rs 10,000 on it.\n\n“Happy birthday!”\n\nOpen it here: https://noor.example/gift-card#GC-7K2M-9XQP-4HTR\nOr type this code at the checkout: GC-7K2M-9XQP-4HTR\nWhat you do not spend stays on it. You can use it until 31 December 2027."
    );
    expect(giftCardMessage({ ...sold, name: "", kind: "return", message: " " }, { ...about, until: "" })).toMatch(/^Hello there, this is Noor\. We have given you Rs 10,000 as credit\.\n\nOpen/);
  });
});

describe("an order and its gift cards", () => {
  const order = { customerName: "Sara", shippingAddress: "Lahore", items: [], totalAmount: 3000, deliveryFee: 0, discount: 0, paymentMethod: "cash_on_delivery", paymentStatus: "unpaid", status: "pending", paidSoFar: 1500, credits: [line("aaaa", 1000, "paid")] } as unknown as Order;

  it("tell money and cards apart", () => {
    expect([cardMoney(order), moneyIn(order), toCollect(order)]).toEqual([1000, 500, 1500]);
    expect([cardMoney({}), moneyIn({ paidSoFar: 200 })]).toEqual([0, 200]);
  });

  it("forget what went back, and remember what was only returned later", () => {
    expect(cardsOf({ credits: [line("aaaa", 1000, "paid"), line("aaaa", -1000, "cancelled")] })).toEqual([]);
    expect(cardMoney({ credits: [line("aaaa", 1000, "paid"), line("aaaa", -400, "returned"), line("bbbb", -600, "returned")] })).toBe(1000);
  });

  it("tell the customer what is left to pay", () => {
    const context = { storeName: "Noor", orderNumber: "ORD-1", formatMoney };
    expect(orderWhatsappMessage(order, context)).toContain("Total: Rs 3,000\nRs 1,000 is paid with a gift card.\nLeft to pay: Rs 1,500 (cash on delivery)\n");
    expect(takenOrderMessage(order, { ...context, link: "" })).toContain("*Total: Rs 3,000*\nRs 1,000 is paid with a gift card.\n*Left to pay: Rs 1,500* (cash on delivery)\n");
    expect(takenOrderMessage({ ...order, paymentStatus: "paid", paidSoFar: 3000 }, { ...context, link: "" })).toContain("*Total: Rs 3,000* (paid, thank you)\n\n");
  });
});
