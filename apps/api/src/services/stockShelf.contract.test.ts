import { describe, expect, it } from "vitest";
import { readStock } from "../../../admin/app/inventory/stockNumber.js";
import { listStockShelfSchema, setStockSchema } from "../validations/inventory.validation.js";

describe("a number typed in the stock list", () => {
  it("is the new number, or a change when it starts with + or -", () => {
    expect([readStock("12", 5), readStock("+10", 5), readStock("-2", 5), readStock(" + 3 ", 5), readStock("007", 5)]).toEqual([12, 15, 3, 8, 7]);
  });

  it("never goes below zero or above what the API takes", () => {
    expect([readStock("-9", 5), readStock("9999999", 5), readStock("+9999999", 5)]).toEqual([0, 1_000_000, 1_000_000]);
    const body = { product: "6a5000000000000000000001", variantId: "", from: 5, to: readStock("9999999", 5) };
    expect(setStockSchema.safeParse({ body }).success).toBe(true);
  });

  it("is nothing when it is no number", () => {
    expect(["", "+", "abc", "1.5", "5-2", "--3"].map((text) => readStock(text, 5))).toEqual([null, null, null, null, null, null]);
  });
});

describe("the stock list in the API", () => {
  it("shows everything when nothing is asked", () => {
    expect(listStockShelfSchema.parse({ query: {} }).query).toEqual({ page: 1, limit: 20, search: "", show: "all" });
  });

  it("refuses numbers a shelf cannot have, in plain words", () => {
    const problem = (to: unknown) => setStockSchema.safeParse({ body: { product: "6a5000000000000000000001", from: 5, to } }).error?.issues[0]?.message;
    expect([problem(-1), problem(1.5), problem("3")]).toEqual(["The number cannot be below 0", "Please write a whole number", "Please write a number"]);
  });
});
