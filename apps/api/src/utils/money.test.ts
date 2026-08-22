import { describe, expect, it } from "vitest";
import { roundMoney } from "./money.js";

describe("roundMoney", () => {
  it("leaves an already-clean 2-decimal value unchanged", () => {
    expect(roundMoney(19.99)).toBe(19.99);
    expect(roundMoney(0)).toBe(0);
    expect(roundMoney(100)).toBe(100);
  });

  it("rounds a value with more than 2 decimals to the nearest cent", () => {
    expect(roundMoney(2.9985)).toBe(3);
    expect(roundMoney(16.994999)).toBe(16.99);
    expect(roundMoney(16.995)).toBe(17);
  });

  // The canonical binary-floating-point failure this helper exists to
  // correct: without `+ Number.EPSILON`, `Math.round(1.005 * 100) / 100`
  // evaluates to 1 instead of 1.005's true rounded value 1.01, because
  // 1.005 * 100 is actually 100.49999999999999 in IEEE 754 double.
  it("corrects the classic Math.round(x * 100) / 100 half-cent failure", () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(Math.round(1.005 * 100) / 100).toBe(1); // documents the bug this helper avoids
  });

  it("collapses accumulated float drift from repeated addition back to an exact cent", () => {
    // 0.1 + 0.2 !== 0.3 in IEEE 754 double — a classic source of drift when
    // summing per-item totals across a cart.
    const drifted = 0.1 + 0.2;
    expect(drifted).not.toBe(0.3);
    expect(roundMoney(drifted)).toBe(0.3);
  });

  it("handles negative values (e.g. a discount subtraction going below zero before clamping)", () => {
    expect(roundMoney(-4.995)).toBe(-4.99);
  });
});
