import { describe, expect, it } from "vitest";
import { productParts, readLines } from "../../../../packages/shared/src/productPage/factPlaces";
import { storeType, storeTypes } from "../../../../packages/shared/src/storeTypes";

const fact = (key: string, value: string | string[] | boolean, type = Array.isArray(value) ? "multiSelect" : typeof value === "boolean" ? "boolean" : value.includes("\n") ? "textarea" : "text", label = key) => ({ key, label, type, value });
const read = (kind: string, ...attributes: Array<ReturnType<typeof fact> & { showOnStorefront?: boolean }>) => productParts(storeType(kind), { attributes });

describe("where the owner's answers stand on the product page", () => {
  it("knows only questions that this kind of shop asks", () => {
    for (const type of storeTypes) {
      const keys = type.facts.map(({ key }) => key);
      expect(type.points.length, type.id).toBeGreaterThan(1);
      expect(type.points.length, type.id).toBeLessThanOrEqual(4);
      for (const key of type.points) expect(keys, type.id).toContain(key);
      // A long text has no place beside the price.
      for (const { key, kind } of type.facts) if (kind === "long") expect(type.points).not.toContain(key);
    }
  });

  it("shows nothing for a product without answers", () => {
    expect(productParts(storeType("skincare"), {})).toEqual({ points: [], parts: [], texts: [], care: [], sizeNote: "", table: [] });
  });

  it("puts the strong points beside the price, in the order of the shop", () => {
    const { points, table } = read("jewellery", fact("weight", "3.2 g"), fact("stone", "Pearl"), fact("material", "Sterling silver"));
    expect(points.map(({ key, text }) => [key, text])).toEqual([["material", "Sterling silver"], ["stone", "Pearl"]]);
    // The table is complete, for people who compare.
    expect(table).toHaveLength(3);
  });

  it("leaves the table out when it would only say the same again", () => {
    expect(read("jewellery", fact("stone", "Pearl"), fact("material", "Gold")).table).toEqual([]);
  });

  it("reads ingredients, steps and the box the way people write them", () => {
    const { parts, table } = read(
      "skincare",
      fact("main-ingredients", "Vitamin C: makes the skin look brighter\n\n• Glycerin – keeps water in the skin\nRice water", "textarea"),
      fact("how-to-use", "1. Clean your face.\n2) Two drops, 3 times a week.\r\n - Wait a minute.", "textarea"),
      fact("in-the-box", "Two earbuds, case, cable", "textarea")
    );
    expect(parts.map(({ id, kind }) => [id, kind])).toEqual([["main-ingredients", "pairs"], ["how-to-use", "steps"], ["in-the-box", "list"]]);
    expect(parts[0]!.lines).toEqual([{ title: "Vitamin C", text: "Makes the skin look brighter" }, { title: "Glycerin", text: "Keeps water in the skin" }, { title: "Rice water", text: "" }]);
    expect(parts[1]!.lines.map(({ text }) => text)).toEqual(["Clean your face.", "Two drops, 3 times a week.", "Wait a minute."]);
    expect(parts[2]!.lines.map(({ text }) => text)).toEqual(["Two earbuds", "case", "cable"]);
    expect(table).toEqual([]);
  });

  it("does not cut words, numbers and shades in two", () => {
    expect(readLines("2 drops in the morning\n3.5 ml each\nAnti-ageing care")).toEqual(["2 drops in the morning", "3.5 ml each", "Anti-ageing care"]);
    const [part] = read("skincare", fact("main-ingredients", "Alpha-arbutin: for an even tone\nUse at 8:30", "textarea")).parts;
    expect(part!.lines).toEqual([{ title: "Alpha-arbutin", text: "For an even tone" }, { title: "Use at 8:30", text: "" }]);
  });

  it("keeps a single sentence with the other texts", () => {
    const { parts, texts } = read("skincare", fact("how-to-use", "Use it every evening.", "textarea", "How to use"), fact("all-ingredients", "Aqua, Glycerin", "textarea", "All ingredients"));
    expect(parts).toEqual([]);
    expect(texts).toEqual([{ id: "fact-how-to-use", title: "How to use", text: "Use it every evening." }, { id: "fact-all-ingredients", title: "All ingredients", text: "Aqua, Glycerin" }]);
  });

  it("tells how a perfume smells from the first minute to the last", () => {
    const { parts, table } = read("perfume", fact("base-notes", "Oud", "text", "What stays"), fact("top-notes", "Bergamot", "text", "First, you smell"), fact("scent", ["Woody"]));
    expect(parts).toEqual([{ id: "notes", title: "How it smells", kind: "trail", lines: [{ title: "First, you smell", text: "Bergamot" }, { title: "What stays", text: "Oud" }] }]);
    expect(table).toEqual([]);
    expect(read("perfume", fact("top-notes", "Bergamot"), fact("lasts", "6 to 8 hours")).parts).toEqual([]);
  });

  it("finds care, and the word about the size", () => {
    expect(read("shoes", fact("care", ["Keep dry", "Use leather cream"])).care).toEqual(["Keep dry", "Use leather cream"]);
    expect(read("clothes", fact("care", "Hand wash\nIron on low heat")).care).toEqual(["Hand wash", "Iron on low heat"]);
    expect(read("shoes", fact("fit", "Runs small, take one size up")).sizeNote).toBe("Runs small, take one size up");
    expect(read("clothes", fact("fit", "Slim")).sizeNote).toBe("");
  });

  it("never shows what the owner has hidden", () => {
    const hidden = (key: string, value: string) => ({ ...fact(key, value), showOnStorefront: false });
    expect(read("jewellery", hidden("material", "Gold"), hidden("care", "Keep dry"))).toMatchObject({ points: [], care: [], table: [] });
  });
});
