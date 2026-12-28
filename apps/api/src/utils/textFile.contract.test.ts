import { describe, expect, it } from "vitest";
import { inParts, readTextFile, writeTextFile } from "../../../admin/app/translations/textFile";
import { fieldName, type ShopText } from "../../../admin/app/translations/types";
import { saveTranslationsSchema } from "../validations/translation.validation.js";

const text = (source: string, change: Partial<ShopText> = {}): ShopText => ({ key: source, where: "Lawn suit", field: "description", source, text: "", by: null, ...change });
const shop = [text("Lawn suit", { field: "name", text: "لان سوٹ", by: "hand" }), text('Soft lawn, "airy".\nThree pieces.'), text("=New in", { field: "label" }), text("Cotton")];
const file = writeTextFile(shop, ["English", "Urdu"]);
/** What a translator's program does: fills in a line, and saves in its own way. */
const fill = (source: string, translation: string) => file.replace(new RegExp(`(${source}"?),(?=\r\n)`), `$1,${translation}`);

describe("the spreadsheet for a translator", () => {
  it("has a line for every text, and comes back unchanged without a change", () => {
    expect(file).toContain("Where,What,English,Urdu\r\nLawn suit,Name,Lawn suit,لان سوٹ\r\n");
    expect(readTextFile(file, shop)).toEqual({ changes: [], unknown: 0, problem: "" });
    expect(writeTextFile([text("x".repeat(32_001))], ["English", "Urdu"])).toBe("\uFEFFWhere,What,English,Urdu\r\n");
  });

  it("brings what is new, with the text as the shop has it", () => {
    expect(readTextFile(fill("Cotton", "کاٹن"), shop).changes).toEqual([{ source: "Cotton", text: "کاٹن" }]);
    expect(readTextFile(fill("Three pieces\\.", '"نرم لان۔\r\nتین پیس۔"'), shop).changes).toEqual([{ source: 'Soft lawn, "airy".\nThree pieces.', text: "نرم لان۔\nتین پیس۔" }]);
    expect(readTextFile(fill("=New in", "نیا"), shop).changes).toEqual([{ source: "=New in", text: "نیا" }]);
    // Excel in some countries writes ";" between the cells.
    expect(readTextFile("Where;What;English;Urdu\nLawn suit;Detail;Cotton;کاٹن\n", shop).changes).toEqual([{ source: "Cotton", text: "کاٹن" }]);
  });

  it("never takes a translation away, and counts what is not in the shop any more", () => {
    expect(readTextFile("Where,What,English,Urdu\nLawn suit,Name,Lawn suit,\n,,Gone,گیا\n", shop)).toEqual({ changes: [], unknown: 1, problem: "" });
  });

  it("says when it is another file, or its letters are lost", () => {
    expect(readTextFile("name,price\nLawn suit,4000\n", shop).problem).toMatch(/not the file from this page/);
    expect(readTextFile("", shop).problem).toMatch(/not the file from this page/);
    expect(readTextFile(fill("Cotton", "????"), shop)).toMatchObject({ changes: [], problem: expect.stringContaining("CSV UTF-8") });
  });

  it("is saved in parts that the store takes", () => {
    const items = Array.from({ length: 450 }, (_, index) => ({ source: `Text ${index}`, text: "ا" }));
    const parts = inParts(items);
    expect(parts.map((part) => part.length)).toEqual([200, 200, 50]);
    expect(parts.flat()).toEqual(items);
    for (const part of parts) expect(saveTranslationsSchema.safeParse({ body: { by: "file", items: part } }).success).toBe(true);
    const long = Array.from({ length: 12 }, (_, index) => ({ source: `${index}`, text: "ا".repeat(50_000) }));
    for (const part of inParts(long)) expect(Buffer.byteLength(JSON.stringify({ items: part }))).toBeLessThan(1024 * 1024);
    expect(inParts([])).toEqual([]);
  });

  it("calls every field by a name that people understand", () => {
    expect([fieldName("shortDescription"), fieldName("promoButtonText"), fieldName("question")]).toEqual(["Short description", "Promo button text", "Question"]);
  });
});
