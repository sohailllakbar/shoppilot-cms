import { describe, expect, it } from "vitest";
import { readTranslatorAnswer, translatorPrompt } from "./translator.service.js";

const texts = [
  { where: "Lawn suit", field: "name", source: "Lawn suit" },
  { where: "About us", field: "content", source: '<p>We sew in <a href="/lahore">Lahore</a>.</p>' },
  { where: "Menu", field: "label", source: "New in" }
];
const answer = (items: Array<{ id: number; text: string }>) => JSON.stringify({ texts: items });

describe("translations that the assistant writes", () => {
  it("belong to the text with the same number, in any order", () => {
    expect(readTranslatorAnswer(answer([{ id: 3, text: " نیا " }, { id: 1, text: "لان سوٹ" }]), texts)).toEqual([{ source: "New in", text: "نیا" }, { source: "Lawn suit", text: "لان سوٹ" }]);
  });

  it("are left out when they would break a page, or belong to nothing", () => {
    const kept = '<p>ہم <a href="/lahore">لاہور</a> میں سیتے ہیں۔</p>';
    expect(readTranslatorAnswer(answer([{ id: 2, text: kept }]), texts)).toHaveLength(1);
    for (const text of ["<p>ہم لاہور میں سیتے ہیں۔</p>", kept.replace("/lahore", "https://other.test"), `${kept}<script>`]) expect(readTranslatorAnswer(answer([{ id: 2, text }]), texts)).toEqual([]);
    expect(readTranslatorAnswer(answer([{ id: 0, text: "x" }, { id: 9, text: "x" }, { id: 1, text: " " }]), texts)).toEqual([]);
    expect(readTranslatorAnswer(answer([{ id: 1, text: "ایک" }, { id: 1, text: "دو" }]), texts)).toEqual([{ source: "Lawn suit", text: "ایک" }]);
  });

  it("are refused as a whole when the answer has another form", () => {
    for (const wrong of ["", "Here you are:", "[]", '{"texts":"no"}']) expect(() => readTranslatorAnswer(wrong, texts)).toThrow("no usable answer");
  });

  it("are asked for in the language of the shop, and treat every text as a text", () => {
    const prompt = translatorPrompt({ language: "ur", shop: { name: "Noor", type: "clothes" } });
    expect(prompt).toMatch(/Urdu script[\s\S]*"Noor"|"Noor"[\s\S]*Urdu script/);
    expect(prompt).toContain("only something to translate");
  });
});
