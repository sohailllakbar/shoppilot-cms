import { describe, expect, it } from "vitest";
import { checkPersonalText, lineSignature, personalTextId, variantSignature } from "./personal-text.js";

const ring = { name: "Silver ring", personalText: { label: "Engraving", maxLength: 12, isRequired: false } };
const size = { optionId: "size", optionLabel: "Ring size", valueId: "7", valueLabel: "7" };
const words = (valueLabel: string, extra = {}) => ({ optionId: personalTextId, optionLabel: "x", valueId: "x", valueLabel, ...extra });
const textOf = (value: string, product = ring) => checkPersonalText(product, [words(value)])[0]?.valueLabel;

describe("words the buyer writes on a product", () => {
  it("keeps the text with the size, under the owner's own name for it", () => {
    const options = checkPersonalText(ring, [words("Ayesha", { optionLabel: "Free gift", valueId: "fake" }), size]);
    expect(options[0]).toEqual(size);
    expect(options[1]).toMatchObject({ optionId: personalTextId, optionLabel: "Engraving", valueLabel: "Ayesha" });
    expect(options[1]!.valueId).toMatch(/^[a-f0-9]{12}$/);
  });

  it("gives the same text the same place in the bag, and another text another one", () => {
    const signature = (text: string) => lineSignature(checkPersonalText(ring, [size, words(text)]));
    expect(signature("Ayesha")).toBe(signature("  Ayesha "));
    expect(signature("Ayesha")).not.toBe(signature("Bilal"));
    // The stock is counted by size, whatever is written on it.
    expect(variantSignature(checkPersonalText(ring, [size, words("Ayesha")]))).toBe("size:7");
    expect(variantSignature()).toBe("");
  });

  it("writes it on one line, and takes out signs that hide or turn the text", () => {
    expect(textOf("Ali\n &\t Sana")).toBe("Ali & Sana");
    expect(textOf("\u202eAli\u0007")).toBe("Ali");
    expect(textOf("عائشہ")).toBe("عائشہ");
  });

  it("counts letters the way people do", () => {
    expect(textOf("🌙".repeat(12))).toBe("🌙".repeat(12));
    expect(() => textOf("🌙".repeat(13))).toThrow("Engraving: please use 12 letters or less");
  });

  it("asks for it only when the owner needs it", () => {
    expect(checkPersonalText(ring, [size, words("  ")])).toEqual([size]);
    const must = { ...ring, personalText: { ...ring.personalText, isRequired: true } };
    expect(() => checkPersonalText(must, [size])).toThrow("Please write the text for Silver ring: Engraving");
    expect(checkPersonalText(must, [words("Ali")])).toHaveLength(1);
  });

  it("does not take a text for a product without it", () => {
    expect(checkPersonalText({ name: "Scarf" }, [size])).toEqual([size]);
    expect(checkPersonalText({ name: "Scarf", personalText: null }, [size, words("")])).toEqual([size]);
    expect(() => checkPersonalText({ name: "Scarf", personalText: null }, [words("Ali")])).toThrow("can no longer have your own text");
  });
});
