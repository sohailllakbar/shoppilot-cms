import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { keepsItsWords, shownKeys as storeKeys } from "../../../../packages/shared/src/answerWords";
import { ar } from "../../../../packages/shared/src/words/ar";
import { ur } from "../../../../packages/shared/src/words/ur";
import { needsWriting, shownKeys, textKey, textsOf } from "./shop-texts.js";
import { standardWords } from "./standard-words.js";

/** Sentences with a name in them, such as "Only {count} left", are never what an owner writes. */
const wordOf = (word: (typeof ur)[string] | undefined) => (typeof word === "string" ? word : word?.other ?? "");
const standard = Object.keys(ur).filter((text) => !text.includes("{")).sort().map((text) => [text, [wordOf(ur[text]), wordOf(ar[text])]] as const);

if (process.env.UPDATE_WORDS) {
  const lines = standard.map(([text, words]) => `  [${JSON.stringify(text)}, ${JSON.stringify(words).replace('","', '", "')}]`).join(",\n");
  writeFileSync(
    join(__dirname, "standard-words.ts"),
    `/**\n * What the store itself says in Urdu and Arabic (packages/shared/src/words). An owner does not have to write these again, and emails use them too.\n * Made by: UPDATE_WORDS=1 npx vitest run src/utils/shopTexts.contract.test.ts\n */\nexport const standardWords: ReadonlyMap<string, readonly [ur: string, ar: string]> = new Map<string, readonly [string, string]>([\n${lines}\n]);\n`
  );
}

describe("the texts of a shop that need a second language", () => {
  it.skipIf(process.env.UPDATE_WORDS)("knows the same standard words as the store", () => expect([...standardWords]).toEqual(standard));

  it("finds texts under the same names as the store", () => {
    expect(shownKeys.source).toBe(storeKeys.source);
    // Each of these is either read in parts, or never shown to be translated.
    expect([...keepsItsWords].sort()).toEqual(["attributes", "colors", "gift", "options", "payTo", "personalText", "selectedOptions", "sizeChart", "variants"]);
  });

  it("finds what a shopper sees of a product, and nothing else", () => {
    const product = {
      _id: "6a15e65a9952bb8296e6495e",
      name: "Lawn suit",
      slug: "lawn-suit",
      sku: "LAWN-1",
      images: ["https://photos.test/a.jpg"],
      description: "Soft lawn.\nThree pieces.",
      sizes: ["S", "XL", "Free size"],
      colors: ["Mint green"],
      tags: ["summer"],
      options: [{ id: "size", name: "Size", type: "text", choices: [{ id: "a", label: "Free size", value: "free-size", colorHex: "#aabbcc" }] }],
      variants: [{ id: "v1", optionValues: { size: "Free size" }, title: "Internal" }],
      attributes: [{ key: "fabric", label: "Fabric", type: "text", value: "Pure lawn" }, { key: "care", label: "Care", value: ["Wash cold", "Dry in the shade"] }, { key: "weight", label: "Weight", value: "250 g" }],
      personalText: { label: "Your name", hint: "Up to two words", maxLength: 20 },
      createdAt: new Date()
    };
    expect(textsOf(product).map(({ text }) => text)).toEqual(["Lawn suit", "Soft lawn.\nThree pieces.", "Free size", "Mint green", "summer", "Size", "Free size", "Fabric", "Pure lawn", "Care", "Wash cold", "Dry in the shade", "Weight", "Your name", "Up to two words"]);
    expect(textsOf(product)[0]).toEqual({ field: "name", text: "Lawn suit" });
  });

  it("does not ask for what is there already", () => {
    expect(needsWriting("Add to bag", "ur")).toBe(false);
    expect(needsWriting("Our lawn suits", "ur")).toBe(true);
    expect(needsWriting("ہمارے سوٹ", "ur")).toBe(false);
    expect(needsWriting("ہمارے سوٹ", "en")).toBe(true);
    expect(needsWriting("Our suits", "en")).toBe(false);
  });

  it("gives a changed text another key", () => {
    expect(textKey("Lawn suit")).toBe(textKey("Lawn suit"));
    expect(textKey("Lawn suit")).not.toBe(textKey("Lawn suits"));
  });
});
