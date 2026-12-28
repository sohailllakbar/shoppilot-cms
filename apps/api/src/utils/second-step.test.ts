import { describe, expect, it } from "vitest";
import { codeAppAddress, codeAt, hashSpareCode, lockSecret, matchingStep, newSecret, newSpareCodes, openSecret, tidyCode, toBase32 } from "./second-step.js";

// The worked examples of RFC 6238, appendix B (the last six of its eight numbers).
const secret = Buffer.from("12345678901234567890");
const at = (second: number) => Math.floor(second / 30);

describe("codes from the phone", () => {
  it.each([[59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"]])("at second %i it is %s", (second, code) => {
    expect(codeAt(secret, at(second))).toBe(code);
  });

  it("count half a minute before and after, and no longer", () => {
    const now = 1_234_567_890_000;
    const step = at(1_234_567_890);
    for (const shift of [-1, 0, 1]) expect(matchingStep(secret, codeAt(secret, step + shift), now)).toBe(step + shift);
    for (const shift of [-2, 2]) expect(matchingStep(secret, codeAt(secret, step + shift), now)).toBeNull();
    expect(matchingStep(newSecret(), codeAt(secret, step), now)).toBeNull();
  });

  it("writes the secret as code apps want it", () => {
    expect(toBase32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(codeAppAddress(secret, "noor+shop@example.com")).toBe("otpauth://totp/ShopPilot:noor%2Bshop%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=ShopPilot");
  });
});

describe("spare codes", () => {
  it("are ten different ones that nobody misreads", () => {
    const codes = newSpareCodes();
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){2}$/);
  });

  it("may be typed with capitals and without the lines", () => {
    const [code] = newSpareCodes();
    expect(hashSpareCode(` ${code!.toUpperCase().replaceAll("-", " ")} `)).toBe(hashSpareCode(code!));
    expect(tidyCode("123 456")).toBe("123456");
  });
});

describe("the secret in the database", () => {
  it("opens only with the secret of this server", () => {
    const locked = lockSecret(secret, "server");
    expect(openSecret(locked, "server")!.equals(secret)).toBe(true);
    expect(openSecret(locked, "another server")).toBeNull();
    expect(openSecret("nonsense", "server")).toBeNull();
    expect(lockSecret(secret, "server")).not.toBe(locked);
  });
});
