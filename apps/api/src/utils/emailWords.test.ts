import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { orderConfirmationEmail, orderStatusEmail, paymentAnswerEmail, returnDecisionEmail, customerPasswordResetEmail } from "./email-templates.js";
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
      customerPasswordResetEmail({ storeName: "Noor", url: "https://noor.test/ur/reset-password#token=1", minutes: 30, speak: urdu })
    ];
    const known = /Noor|ORD-\w+|RET-1|Rs|EID10|GST|TCS|House|Lahore|Ring twice|Eid mubarak|help@noor\.test|https?:\S+/g;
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
