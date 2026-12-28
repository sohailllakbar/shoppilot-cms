import { describe, expect, it } from "vitest";
import { bookedAs, payToText, sameReference } from "./pay-to.js";

describe("where the money goes", () => {
  it("writes the accounts in plain words, one block for each", () => {
    expect(payToText([{ kind: "bank", name: "My Bank", title: "Demo Shop", number: "PK00 1" }, { kind: "wallet", name: "Easypaisa", title: "", number: "0300 1" }], " Ask us first. ")).toBe("My Bank\nDemo Shop\nPK00 1\n\nEasypaisa\n0300 1\n\nAsk us first.");
    expect(payToText([], "")).toBe("");
  });

  it("knows a wallet by its name, however it is written", () => {
    expect(bookedAs({ kind: "wallet", name: "Easy Paisa" })).toEqual({ paymentMethod: "wallet", paymentProvider: "easypaisa" });
    expect(bookedAs({ kind: "wallet", name: "JAZZCASH" }).paymentProvider).toBe("jazzcash");
    expect(bookedAs({ kind: "wallet", name: "Another" })).toEqual({ paymentMethod: "wallet", paymentProvider: "other" });
    expect(bookedAs(null)).toEqual({ paymentMethod: "bank_transfer", paymentProvider: "bank" });
  });

  it("finds the same transfer in another writing, and not a longer number", () => {
    expect(sameReference("ft2512-99")!.test("FT 2512 99")).toBe(true);
    expect(sameReference("251299")!.test("2512990")).toBe(false);
    expect(sameReference("(.*)+12")).toBe(null);
  });
});
