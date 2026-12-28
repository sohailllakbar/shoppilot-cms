import { describe, expect, it } from "vitest";
import { dayMessage } from "../../../admin/app/day-messages/message";
import { greeting } from "../../../admin/app/customers/customerText";
import { giftCardMessage } from "../../../admin/app/gift-cards/cardText";
import { leftBagMessage } from "../../../admin/app/left-bags/message";
import { messageWords, sayIn, writingTo } from "../../../admin/app/lib/shopperWords";
import type { Order } from "../../../admin/app/orders/types";
import { advanceMessage, orderWhatsappMessage, takenOrderMessage } from "../../../admin/app/orders/whatsappMessage";

/** The ready WhatsApp messages in Urdu and Arabic. That the English ones stay as they are is checked with each of them. */
describe("messages to shoppers in their language", () => {
  const order = {
    customerName: "سارہ خان",
    shippingAddress: "مکان 1، لاہور",
    items: [{ product: "p", name: "کرتا", image: "", price: 4000, quantity: 2, total: 8000 }],
    totalAmount: 7400,
    deliveryFee: 0,
    discount: 600,
    couponCode: "777",
    paymentMethod: "cash_on_delivery",
    paymentStatus: "unpaid",
    status: "pending"
  } as unknown as Order;
  const context = { storeName: "نور", orderNumber: "55", formatMoney: (value: number) => `${value}` };

  it("have the same values in both", () => {
    const names = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();
    for (const [sentence, both] of Object.entries(messageWords)) for (const text of both) expect([sentence, names(text)]).toEqual([sentence, names(sentence)]);
  });

  it("leave no English word behind", () => {
    for (const language of ["ur", "ar"] as const) {
      const pay = { ...context, language, bankDetails: "0123", link: "/1" };
      const states: Array<Partial<Order>> = [
        ...(["pending", "confirmed", "shipped", "delivered", "cancelled"] as const).map((status) => ({ status })),
        { status: "shipped", tracking: { courier: "9", number: "8", url: "" } },
        { status: "cancelled", cameBack: { at: "", reason: "refused", isSellable: true } }
      ];
      const about = { customerName: "سارہ", storeName: "نور", link: "/1", code: { code: "7", off: "10%" }, language };
      const written = [
        ...states.map((change) => orderWhatsappMessage({ ...order, ...change }, { ...context, language })),
        ...[{}, { paymentStatus: "paid" }, { paymentMethod: "bank_transfer" }].map((change) => takenOrderMessage({ ...order, ...change } as Order, pay)),
        ...["0123", ""].map((bankDetails) => advanceMessage(order, { ...pay, bankDetails }, 500)),
        advanceMessage({ ...order, paymentMethod: "bank_transfer" }, pay, 500),
        ...(["review", "thanks", "refill"] as const).flatMap((kind) => [0, 1, 2, 3].map((count) => dayMessage({ ...about, kind, number: count, items: Array.from({ length: count }, () => ({ slug: "", name: "کرتا" })) }))),
        leftBagMessage({ ...about, items: [{ name: "کرتا", quantity: 3 }] }),
        ...[orderWhatsappMessage, takenOrderMessage].map((write) => write({ ...order, paidSoFar: 400, credits: [{ card: "1", end: "2", amount: 400, why: "paid" }] }, pay)),
        ...(["sold", "return"] as const).flatMap((kind) => ["", "سارہ"].map((name) => giftCardMessage({ name, kind, left: 500, message: "مبارک", code: "77" }, { ...about, formatMoney: context.formatMoney, until: name && "31" }))),
        greeting("سارہ", "نور", language),
        greeting("", "نور", language)
      ];
      for (const text of written) expect(text).not.toMatch(/[a-z{}]/i);
    }
  });

  it("follow the order, and else the first language of the shop", () => {
    const shop = { language: "en", secondLanguage: "ur" };
    expect(writingTo(shop, "ur")).toEqual({ language: "ur", prefix: "/ur" });
    for (const used of ["", undefined, "ar", "en"]) expect(writingTo(shop, used)).toEqual({ language: "en", prefix: "" });
    expect(writingTo({ language: "ar", secondLanguage: "" }, "ur")).toEqual({ language: "ar", prefix: "" });
    expect(writingTo(null)).toEqual({ language: "en", prefix: "" });
    expect(sayIn("ur")("Total: {amount}", { amount: "5" })).toBe("کل رقم: 5");
  });
});
