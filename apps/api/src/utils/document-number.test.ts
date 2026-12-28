import { describe, expect, it } from "vitest";
import { nextDocumentNumber, saveWithNumber } from "./document-number.js";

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

describe("saveWithNumber", () => {
  const taken = (field: string) => Object.assign(new Error("E11000"), { code: 11000, keyPattern: { storeId: 1, [field]: 1 } });

  it("gives everybody who saves at the same moment a number of their own, without a gap", async () => {
    const used = new Set<number>();
    const next = async () => String(Math.max(0, ...used) + 1);
    const save = async (number: string) => {
      if (used.has(Number(number))) throw taken("transactionNumber");
      used.add(Number(number));
      return number;
    };
    const saved = await Promise.all(Array.from({ length: 6 }, () => saveWithNumber("transactionNumber", undefined, next, save)));
    expect(saved.map(Number).sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("does not try again for a typed number or another problem", async () => {
    let tries = 0;
    const fail = (error: Error) => async () => {
      tries += 1;
      throw error;
    };
    await expect(saveWithNumber("transactionNumber", "MINE-1", async () => "never", fail(taken("transactionNumber")))).rejects.toThrow("E11000");
    await expect(saveWithNumber("transactionNumber", undefined, async () => "1", fail(taken("orderId")))).rejects.toThrow("E11000");
    await expect(saveWithNumber("transactionNumber", undefined, async () => "1", fail(new Error("no database")))).rejects.toThrow("no database");
    expect(tries).toBe(3);
  });
});
