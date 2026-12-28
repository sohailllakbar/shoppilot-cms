import { describe, expect, it } from "vitest";
import { dayMessage, namesText, ordinal, pageOf, sayNoLine } from "../../../admin/app/day-messages/message";
import { whatsappLink } from "../../../../packages/shared/src";

const cream = { slug: "rose-cream", name: "Rose Cream" };
const soap = { slug: "soap", name: "Soap" };
const parts = { customerName: "Ayesha Noor", storeName: "Bags & More", items: [cream], number: 3, link: "https://shop.example/x" };

describe("the messages of the day", () => {
  it("names one or two things, and counts the others", () => {
    expect([namesText([cream]), namesText([cream, soap]), namesText([cream, soap, cream]), namesText([])]).toEqual(["Rose Cream", "Rose Cream and Soap", "Rose Cream and 2 more", "your order"]);
  });

  it("counts as people do", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "103rd", "111th"]);
  });

  it("asks how it is, thanks, or says that it runs out", () => {
    expect(dayMessage({ ...parts, kind: "review" })).toBe(`Hello Ayesha, this is Bags & More. We hope you like your Rose Cream. Thank you for your order!\n\nHow is it? A few stars take half a minute, and they help other people to choose: https://shop.example/x\n\nIs something not right? Then please write back, and we help you.\n\n${sayNoLine}`);
    expect(dayMessage({ ...parts, kind: "thanks" })).toBe(`Hello Ayesha, this is Bags & More. This was your 3rd order with us. Thank you so much! It means a lot to us.\n\n${sayNoLine}`);
    expect(dayMessage({ ...parts, kind: "thanks", number: 1 })).toContain("Thank you for your order.");
    expect(dayMessage({ ...parts, kind: "refill", code: { code: "AGAIN", off: "10%" } })).toBe(`Hello Ayesha, this is Bags & More. Your Rose Cream should be nearly empty by now.\n\nYou can order again here: https://shop.example/x\n\nWith the code AGAIN you get 10% off.\n\n${sayNoLine}`);
  });

  it("never pays for stars", () => {
    expect(dayMessage({ ...parts, kind: "review", code: { code: "AGAIN", off: "10%" } })).not.toContain("AGAIN");
  });

  it("says in every one how to say no, and survives the way to WhatsApp", () => {
    for (const kind of ["review", "thanks", "refill"] as const) {
      const text = dayMessage({ ...parts, kind });
      expect(text.endsWith(sayNoLine)).toBe(true);
      expect(new URL(whatsappLink("0300 7654321", { currency: "PKR", text })).searchParams.get("text")).toBe(text);
    }
  });

  it("leads to the right page", () => {
    expect([pageOf("review", "abc", [cream]), pageOf("refill", "", [cream]), pageOf("refill", "", [cream, soap]), pageOf("thanks", "", [cream])]).toEqual(["/rate/abc", "/products/rose-cream", "/products", "/products"]);
  });
});
