import { describe, expect, it } from "vitest";
import { leftText, readCost } from "../../../admin/app/earnings/costText";
import { monthFrom, nameOf } from "../../../admin/app/earnings/months";
import { monthBefore } from "./earnings.js";

const money = (value: number) => `Rs ${value}`;

describe("what an owner writes about costs", () => {
  it("knows that empty is not the same as nothing", () => {
    expect(["", " ", "0", ".", "1.2.3"].map(readCost)).toEqual([null, null, null, null, null]);
    expect(["850", "12.5"].map(readCost)).toEqual([850, 12.5]);
  });

  it("says what is left of a price", () => {
    expect(leftText(1000, 600, money)).toBe("You sell it for Rs 1000, so Rs 400 are left from each piece (40%).");
    expect(leftText(1000, 1000, money)).toContain("not more than it costs you");
    expect([leftText(0, 600, money), leftText(1000, null, money)]).toEqual(["", ""]);
  });

  it("walks through the months like the API does", () => {
    for (const month of ["2026-01", "2026-03", "2026-12"]) expect(monthFrom(month, -1)).toBe(monthBefore(month));
    expect([monthFrom("2026-12", 1), nameOf("2026-12"), nameOf("2026-12", true)]).toEqual(["2027-01", "December 2026", "December"]);
  });
});
