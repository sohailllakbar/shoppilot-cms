import { describe, expect, it } from "vitest";
import { nextDocumentNumber } from "./document-number.js";

const year = new Date().getFullYear();

describe("nextDocumentNumber", () => {
  it("starts at one and continues after the highest number in use, whatever was deleted below it", async () => {
    expect(await nextDocumentNumber("PAY", async () => null)).toBe(`PAY-${year}-000001`);
    expect(await nextDocumentNumber("PAY", async () => `PAY-${year}-000041`)).toBe(`PAY-${year}-000042`);
  });

  it("only looks at automatic numbers of this prefix", async () => {
    let pattern = /never/;
    await nextDocumentNumber("A.B", async (used) => ((pattern = used), null));
    expect(pattern.test(`A.B-${year}-000007`)).toBe(true);
    expect(pattern.test(`AxB-${year}-000007`)).toBe(false);
    expect(pattern.test(`A.B-${year}-custom`)).toBe(false);
  });
});
