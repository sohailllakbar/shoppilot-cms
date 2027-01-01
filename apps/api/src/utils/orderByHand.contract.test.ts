import { describe, expect, it } from "vitest";
import { addLine, emptyDraft, missingIn, orderBody, plainForm, quoteBody, refusedField, roomFor, type Line } from "../../../admin/app/orders/new/byHand";
import { takenOrderMessage } from "../../../admin/app/orders/whatsappMessage";
import type { Order } from "../../../admin/app/orders/types";
import { places } from "../shopKits/places.js";
import { quoteByHandSchema, takeByHandSchema } from "../validations/orderByHand.validation.js";
import { addressFormOf, phoneMistakes, readAddress } from "./address.js";

const product = "a".repeat(24);
const size = (label: string) => [{ optionId: "size", optionLabel: "Size", valueId: label.toLowerCase(), valueLabel: label }];
const line = (label: string, more: Partial<Line> = {}): Line => ({ product, name: "Dress", image: "", price: 3000, stock: 2, quantity: 1, selectedOptions: size(label), variantId: label, ...more });
const ready = { ...emptyDraft("whatsapp"), lines: [line("M")], name: "Hina Malik", phone: "0300 1234567", address: "House 5", city: "Lahore", pay: "cash_on_delivery" };

describe("the page for an order by hand", () => {
  it("sends what the API reads, for a parcel and at the counter", () => {
    expect(quoteByHandSchema.safeParse({ body: quoteBody(ready) }).error).toBeUndefined();
    const parcel = takeByHandSchema.parse({ body: orderBody({ ...ready, giftCard: "GC-7K2M-9XQP-4HTR, gc 2222 3333 4444" }, { totalAmount: 3200, toPay: 1200 }) }).body;
    expect([parcel.customerName, parcel.expectedTotal, parcel.expectedToPay, parcel.items[0]?.selectedOptions, parcel.from]).toEqual(["Hina Malik", 3200, 1200, size("M"), "whatsapp"]);
    expect(parcel.giftCodes).toEqual(["GC-7K2M-9XQP-4HTR", "gc 2222 3333 4444"]);
    const half = { ...ready, giftCard: "GC-7K2M-9X" };
    expect([quoteBody(half).giftCodes, missingIn(half)?.field, missingIn({ ...ready, giftCard: "GC-7K2M-9XQP-4HTR," })]).toEqual([[], "giftCard", null]);
    expect(takeByHandSchema.safeParse({ body: orderBody({ ...emptyDraft("counter"), lines: [line("M")], pay: "cash" }) }).error).toBeUndefined();
  });

  it("keeps one line for one size, and never more than there are", () => {
    const two = addLine(addLine([line("M")], line("M")), line("M"));
    expect(two.map(({ quantity }) => quantity)).toEqual([2]);
    expect(addLine(two, line("L")).map(({ variantId, quantity }) => [variantId, quantity])).toEqual([["M", 2], ["L", 1]]);
  });

  it("counts pieces with different names on them from the same pile", () => {
    const named = (words: string) => line("M", { selectedOptions: [...size("M"), { optionId: "own.text", optionLabel: "Name", valueId: "text", valueLabel: words }] });
    const lines = addLine([named("Hina")], named("Bilal"));
    expect(lines).toHaveLength(2);
    expect(roomFor(lines, lines[0]!)).toBe(1);
  });

  it("asks for what the API would refuse", () => {
    expect(missingIn(ready)).toBeNull();
    expect(missingIn({ ...ready, lines: [] })?.field).toBe("lines");
    for (const field of ["phone", "name", "address"] as const) {
      const draft = { ...ready, [field]: "" };
      expect(missingIn(draft)?.field).toBe(field);
      expect(takeByHandSchema.safeParse({ body: orderBody(draft) }).success).toBe(false);
    }
    expect(missingIn({ ...emptyDraft("counter"), lines: [line("M")] })).toBeNull();
  });

  it("asks for the address of each country, no more and no less than the API", () => {
    expect(addressFormOf("Pakistan")).toEqual({ ...plainForm, country: "Pakistan" });
    for (const { country } of places) {
      const form = addressFormOf(country);
      const { region, postcode, code } = form;
      const full = { ...ready, region: region?.choices?.[0]?.[0] ?? region?.example ?? "", postcode: postcode?.example ?? "", addressCode: code?.example ?? "" };
      const refusedBy = (draft: typeof full) => readAddress(country, takeByHandSchema.parse({ body: orderBody(draft) }).body).mistakes;
      expect([missingIn(full, form), refusedBy(full)], country).toEqual([null, []]);
      for (const part of ["city", "region", "postcode", "addressCode"] as const) {
        const draft = { ...full, [part]: "" };
        expect(missingIn(draft, form)?.field ?? "", `${country} without ${part}`).toBe(refusedField(refusedBy(draft))?.field ?? "");
      }
    }
  });

  it("sends the country, and asks for a phone number that works from there", () => {
    const countries = ["Pakistan", "Qatar", "United Kingdom"];
    const form = addressFormOf("Qatar");
    const abroad = { ...ready, country: "Qatar", city: "Doha", address: "Street 840", phone: "+974 3312 3456" };
    expect(takeByHandSchema.parse({ body: orderBody(abroad) }).body.country).toBe("Qatar");
    expect([quoteBody({ ...abroad, from: "counter" }).country, quoteBody(ready).country]).toEqual(["", ""]);
    expect(missingIn(abroad, form, countries)).toBeNull();
    for (const phone of ["3312 3456", "0300 1234567", "00974 3312 3456", "+974 3312 3456", "(+974) 3312 3456"]) {
      expect(missingIn({ ...abroad, phone }, form, countries)?.text ?? "", phone).toBe(phoneMistakes(phone)[0]?.message ?? "");
    }
    expect(missingIn({ ...ready, country: "Pakistan" }, plainForm, countries)).toBeNull();
    expect(missingIn({ ...abroad, country: "Canada", phone: "+1 416 555 0100" }, form, countries)).toEqual({ field: "country", text: "You do not send to Canada. Please choose another country." });
    expect(refusedField([{ field: "country", message: "No." }])).toEqual({ field: "country", text: "No." });
  });

  it("says it in words that fit into a sentence", () => {
    const say = (country: string, changes: object) => missingIn({ ...ready, ...changes }, addressFormOf(country))?.text;
    expect([say("United States", {}), say("United States", { region: "TX" }), say("United Kingdom", { city: "" }), say("Spain", {})]).toEqual(["Please choose the state.", "Please write the ZIP code.", "Please write the town or city.", "Please write the province."]);
    expect(say("United States", { region: "Texas is big", postcode: "78701" })).toBe("Please choose the state.");
  });
});

describe("the message for an order that was written down", () => {
  const order = {
    customerName: "Hina Malik", shippingAddress: "House 5, Lahore", paymentMethod: "bank_transfer", paymentStatus: "unpaid", status: "confirmed", subtotal: 6000, discount: 500, discountLines: [{ label: "Special price", amount: 500 }], deliveryFee: 200, totalAmount: 5700,
    items: [{ product, name: "Dress", image: "", price: 3000, quantity: 2, total: 6000, selectedOptions: size("M") }]
  } as unknown as Order;
  const words = (changes: Partial<Order> = {}) => takenOrderMessage({ ...order, ...changes }, { storeName: "Demo", orderNumber: "ORD-1", formatMoney: (value) => `Rs ${value}`, bankDetails: "Bank 1\nDemo, 000", link: "https://demo.example/track" });

  it("has every amount, and where to send the money", () => {
    expect(words()).toBe("Hello Hina, this is Demo. Thank you for your order ORD-1.\n\n2 × Dress (M): Rs 6000\nSpecial price: − Rs 500\nDelivery: Rs 200\n*Total: Rs 5700*\n\nWe send it to: House 5, Lahore\n\nPlease send the money to:\nBank 1\nDemo, 000\n\nWrite ORD-1 with it. When it is sent, please write the number of the transfer here: https://demo.example/track\n\nIf anything is not right, please tell us here.");
  });

  it("asks nobody for money who has paid", () => {
    expect(words({ paymentStatus: "paid" })).not.toContain("Bank 1");
    expect(words({ paymentMethod: "cash_on_delivery" })).toContain("*Total: Rs 5700* (cash on delivery)");
  });
});
