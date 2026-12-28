import { describe, expect, it } from "vitest";
import { phonePattern } from "./phone-search.js";

describe("phonePattern", () => {
  it("finds a number however the shopper or the owner wrote it", () => {
    const written = ["0300 1234567", "+92 300 1234567", "0092-300-1234567", "03001234567", "(0300) 123 45 67"];
    for (const search of written) for (const saved of written) expect(phonePattern(search)?.test(saved), `${search} finds ${saved}`).toBe(true);
    expect(phonePattern("0300 1234567")?.test("0300 1234568")).toBe(false);
  });

  it("finds part of a number, and leaves words and two digits alone", () => {
    expect(phonePattern("4567")?.test("0300 123 45 67")).toBe(true);
    expect([phonePattern("Sana"), phonePattern("12"), phonePattern("a@b.com"), phonePattern("")]).toEqual([null, null, null, null]);
  });
});
