import { describe, expect, it } from "vitest";
import { rateCodeOf, readRateCode } from "./rate-code.js";

const order = "6a500000000000000000004b";

describe("the code of an order", () => {
  it("opens that order and no other", () => {
    const code = rateCodeOf(order);
    expect(code).toHaveLength(40);
    expect(readRateCode(code)).toBe(order);
    expect(readRateCode(`6a500000000000000000004c${code.slice(24)}`)).toBeNull();
  });

  it("is not something a stranger can make up", () => {
    expect(readRateCode(order)).toBeNull();
    expect(readRateCode(`${order}0000000000000000`)).toBeNull();
    expect(readRateCode("")).toBeNull();
    expect(readRateCode(`${rateCodeOf(order)}0`)).toBeNull();
  });
});
