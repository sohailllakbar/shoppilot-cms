import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { giftCardEmail, orderConfirmationEmail, orderStatusEmail, paymentAnswerEmail, returnDecisionEmail, customerPasswordResetEmail } from "./email-templates.js";
import { speaker } from "./email-words.js";
import { languageFor } from "./shop-language.js";

const order = {
  orderNumber: "ORD-ABC123",
  items: [
    { name: "Mint kurta", quantity: 2, total: 8000, selectedOptions: [{ optionLabel: "Select size", valueLabel: "Free size" }] },
    { name: "Silk scarf (free gift)", quantity: 1, total: 0 }
  ],
  subtotal: 8000,
  deliveryFee: 0,
  discount: 800,
  couponCode: "EID10",
  taxLines: [{ label: "GST", amount: 100, included: true }],
  totalAmount: 7200,
  paymentMethod: "bank_transfer",
  shippingAddress: "House 1 <b>\nLahore",
  deliveryNote: "Ring twice",
  gift: { isWrapped: true, message: "Eid mubarak" },
  tracking: { courier: "TCS", number: "779", url: "https://tcs.test/779" }
};
const own: Record<string, string> = { "Mint kurta": "پودینہ کرتا", "Silk scarf": "ریشمی اسکارف", "Free size": "فری سائز" };
const urdu = speaker("ur", (text) => own[text] ?? text);
const shop = { storeName: "Noor", currency: "Rs", supportEmail: "help@noor.test", ordersLink: { label: "Track your order", url: "https://noor.test/ur/track-order" } as const };
const plain = (text: string) => text.replace(/[\u2066-\u2069]/g, "");

const card = new Types.ObjectId();
const withCard = { ...order, credits: [{ card, end: "4HTR", amount: 1000, why: "paid" as const }], paidSoFar: 1000 };
const giftCard = { code: "GC-7K2M-9XQP-4HTR", left: 1500, message: "Eid mubarak", isCredit: false };

describe("emails about gift cards", () => {
  it("say what the card pays and what is left, also of a transfer", () => {
    const { text } = orderConfirmationEmail({ ...shop, bankDetails: "Meezan 0123", order: withCard });
    for (const part of ["Total: Rs 7,200", "Gift card …4HTR: -Rs 1,000\nLeft to pay: Rs 6,200", "Please send Rs 6,200 to:"]) expect(text).toContain(part);
    expect(orderConfirmationEmail({ ...shop, bankDetails: "", order }).text).not.toContain("Left to pay");
  });
  it("say that it is paid after a card, and never what is left to pay", () => {
    const paid = { ...withCard, paymentMethod: "card", paymentStatus: "paid" };
    const { text } = orderConfirmationEmail({ ...shop, bankDetails: "Meezan 0123", order: paid });
    for (const part of ["Gift card …4HTR: -Rs 1,000\nPaid by card: Rs 6,200", "Payment: Paid by card"]) expect(text).toContain(part);
    for (const part of ["Left to pay", "Please send"]) expect(text).not.toContain(part);
    expect(plain(orderConfirmationEmail({ ...shop, bankDetails: "", speak: urdu, order: paid }).text)).toContain("کارڈ سے ادا ہو گیا");
    expect(orderConfirmationEmail({ ...shop, bankDetails: "", order: { ...paid, paymentStatus: "unpaid" } }).text).toContain("Payment: Card");
  });
  it("bring the code, the words of the giver and the last day", () => {
    const { subject, text, html } = giftCardEmail({ ...shop, card: giftCard, until: "31 March 2027", url: "https://noor.test/gift-card#GC-7K2M-9XQP-4HTR" });
    expect(subject).toBe("A gift card from Noor");
    for (const part of ["Eid mubarak", "You have Rs 1,500 to spend at Noor.", "GC-7K2M-9XQP-4HTR", "until 31 March 2027"]) for (const written of [text, html]) expect(written).toContain(part);
    expect(giftCardEmail({ ...shop, card: { ...giftCard, message: "<b>", isCredit: true }, until: "", url: "/" })).toMatchObject({ subject: "Your credit at Noor", html: expect.stringContaining("&lt;b&gt;") });
  });
  it("say credit instead of money after a return", () => {
    const { text } = returnDecisionEmail({ ...shop, orderLink: null, request: { requestNumber: "RET-1", requestType: "return", refundedAmount: 2500, items: [{ name: "Mint kurta", quantity: 1 }] }, decision: "refunded", credits: [{ code: "GC-A", amount: 1000 }, { code: "GC-B", amount: 1500 }] });
    expect(text).toContain("We have given you Rs 2,500 as credit.");
    expect(text).toContain("GC-A: Rs 1,000\nGC-B: Rs 1,500");
    expect(text).not.toContain("sent your refund");
  });
});

describe("emails in the language of the shopper", () => {
  it("say everything in it, also the names of the products", () => {
    const { subject, html, text } = orderConfirmationEmail({ ...shop, bankDetails: "Meezan 0123", order, speak: urdu });
    expect(subject).toBe("Noor پر آپ کا آرڈر ORD-ABC123");
    for (const part of ["پودینہ کرتا × 2 (سائز: فری سائز)", "ریشمی اسکارف (مفت تحفہ) × 1", "رعایت (EID10): -Rs 800", "ڈیلیوری: مفت", "GST شامل ہے: Rs 100", "Rs 7,200", "کارڈ پر:\nEid mubarak", "اپنا آرڈر دیکھیں: https://noor.test/ur/track-order"]) expect(plain(text)).toContain(part);
    expect(html).toMatch(/^\s*<div lang="ur" dir="rtl"/);
    expect(html).toContain("<bdi>House 1 &lt;b&gt;<br>Lahore</bdi>");
  });

  it("leave no English sentence behind, in any of them", () => {
    const written = [
      orderConfirmationEmail({ ...shop, bankDetails: "0123", order, speak: urdu }),
      ...(["confirmed", "shipped", "delivered", "cancelled"] as const).map((status) => orderStatusEmail({ ...shop, order: { ...order, paymentMethod: "cash_on_delivery" }, status, speak: urdu })),
      orderStatusEmail({ ...shop, order, status: "cancelled", hasComeBack: true, speak: urdu }),
      ...[true, false].flatMap((isHere) => ["", "991"].map((reference) => paymentAnswerEmail({ ...shop, orderLink: shop.ordersLink, isHere, payment: { orderNumber: "ORD-1", amount: 10, reference, left: 5, isLeftForCourier: Boolean(reference) }, speak: urdu }))),
      ...(["approved", "rejected", "refunded"] as const).flatMap((decision) => ["return", "exchange"].map((requestType) => returnDecisionEmail({ ...shop, orderLink: shop.ordersLink, request: { requestNumber: "RET-1", requestType, rejectionReason: "0", refundedAmount: 20, items: [{ name: "Mint kurta", quantity: 1 }] }, decision, speak: urdu }))),
      orderConfirmationEmail({ ...shop, bankDetails: "0123", order: { ...withCard, paymentMethod: "store_credit" }, speak: urdu }),
      ...[true, false].map((isCredit) => giftCardEmail({ ...shop, card: { ...giftCard, isCredit }, until: "31", url: "https://noor.test/ur/gift-card#1", speak: urdu })),
      returnDecisionEmail({ ...shop, orderLink: null, request: { requestNumber: "RET-1", requestType: "return", refundedAmount: 20, items: [] }, decision: "refunded", credits: [{ code: giftCard.code, amount: 20 }], speak: urdu }),
      customerPasswordResetEmail({ storeName: "Noor", url: "https://noor.test/ur/reset-password#token=1", minutes: 30, speak: urdu })
    ];
    const known = /Noor|GC-7K2M-9XQP-4HTR|4HTR|ORD-\w+|RET-1|Rs|EID10|GST|TCS|House|Lahore|Ring twice|Eid mubarak|help@noor\.test|https?:\S+/g;
    for (const { subject, html, text } of written) expect(`${subject} ${text} ${html.replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ")}`.replace(known, "").match(/[a-z]{2,}/gi)).toBeNull();
  });

  it("keep every value of a sentence in both languages", () => {
    const source = readFileSync(join(__dirname, "email-words.ts"), "utf8");
    const entries = [...source.matchAll(/^ {2}(?:"([^"]+)"|(\w+)): \["([^"]+)", "([^"]+)"\]/gm)];
    expect(entries.length).toBeGreaterThan(60);
    const names = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();
    for (const [, sentence, word, ur, ar] of entries) for (const translated of [ur!, ar!]) expect([sentence ?? word, names(translated)]).toEqual([sentence ?? word, names((sentence ?? word)!)]);
  });

  it("follow the shopper only while the shop has that language", () => {
    const settings = { language: "en", secondLanguage: "ur" };
    expect(languageFor(settings, "ur")).toEqual({ language: "ur", prefix: "/ur" });
    for (const wanted of ["", null, undefined, "en", "ar", "xx"]) expect(languageFor(settings, wanted)).toEqual({ language: "en", prefix: "" });
    expect(languageFor({ language: "ur", secondLanguage: "" }, "")).toEqual({ language: "ur", prefix: "" });
    expect(languageFor(null, "ur")).toEqual({ language: "en", prefix: "" });
  });
});
