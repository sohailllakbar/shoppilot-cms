import { describe, expect, it } from "vitest";
import { isGiftCode } from "../../../../packages/shared/src/giftCode";
import { endOfCode, makeGiftCode, readGiftCode, sortCodes } from "./gift-code.js";

describe("the code of a gift card", () => {
  const many = Array.from({ length: 500 }, makeGiftCode);

  it("is never the same twice, and has nothing that looks like something else", () => {
    expect(new Set(many).size).toBe(many.length);
    for (const code of many) expect(code).toMatch(/^GC(-[2-9A-HJKMNP-TV-Z]{4}){3}$/);
  });

  it("is read however somebody types it", () => {
    expect(["GC-7K2M-9XQP-4HTR", "gc7k2m9xqp4htr", " gc 7k2m 9xqp 4htr ", "GC–7K2M–9XQP–4HTR"].map(readGiftCode)).toEqual(Array(4).fill("GC-7K2M-9XQP-4HTR"));
    expect(endOfCode("GC-7K2M-9XQP-4HTR")).toBe("4HTR");
  });

  it("is not mixed up with a discount code", () => {
    expect(["EID10", "GC10", "WELCOME-2026", "GC-7K2M-9XQP", "GC-7K2M-9XQP-4HTRR", "GC-0K2M-9XQP-4HTR", ""].map(readGiftCode)).toEqual(Array(7).fill(null));
  });

  it("has the same shape in the store", () => {
    const typed = [...many.slice(0, 50), "gc7k2m9xqp4htr", "EID10", "GC-0K2M-9XQP-4HTR", ""];
    expect(typed.map(isGiftCode)).toEqual(typed.map((code) => readGiftCode(code) !== null));
  });

  it("may stand in the box for discount codes, and counts once", () => {
    expect(sortCodes({ couponCode: "GC7K2M9XQP4HTR", giftCodes: ["gc-7k2m-9xqp-4htr"] })).toEqual({ couponCode: undefined, giftCodes: ["GC-7K2M-9XQP-4HTR"] });
    expect(sortCodes({ couponCode: "EID10" })).toEqual({ couponCode: "EID10", giftCodes: [] });
    // An unknown one is not dropped in silence. The service says that nobody knows it.
    expect(sortCodes({ giftCodes: ["nonsense"] }).giftCodes).toEqual(["NONSENSE"]);
  });
});
