import { getTenantContext } from "../context/tenant-context.js";
import { TranslationModel } from "../models/translation.model.js";
import { textsInAnswer } from "../utils/answer-texts.js";
import { searchPatterns } from "../utils/search.js";
import type { ShopLanguage } from "../utils/shop-language.js";
import { textKey } from "../utils/shop-texts.js";

// The owner's own texts in the second language, for everything that a shopper gets. The admin's side is in translation.service.ts.

type Text = string | null | undefined;

const translationsOf = async (texts: Text[], language: ShopLanguage): Promise<Map<string, string>> => {
  const wanted = [...new Set(texts.filter((text): text is string => Boolean(text)))];
  if (!wanted.length || !getTenantContext()?.storeId) return new Map();
  const known = await TranslationModel.find({ language, key: { $in: wanted.map(textKey) } }).select("source text").lean();
  return new Map(known.map(({ source, text }) => [source, text]));
};

/** The owner's translations of the texts in an answer. The store puts them into the page itself. */
export const wordsForAnswer = async (answer: unknown, language: ShopLanguage) => Object.fromEntries(await translationsOf(textsInAnswer(answer), language));

/** For texts that leave the API as part of a longer one, such as an email. */
export const ownWordsIn = async (texts: Text[], language: ShopLanguage | undefined): Promise<(text: string) => string> => {
  const known = language ? await translationsOf(texts, language) : new Map<string, string>();
  return (text) => known.get(text) ?? text;
};

/** The same in the language of this request. */
export const inShopperLanguage = (texts: Text[]) => ownWordsIn(texts, getTenantContext()?.language);

/** The same letter from another keyboard: Arabic and Urdu ones have their own "ی" and "ک". */
const sameLetters = ["یيىئ", "کك", "ہهةھ", "اأإآ", "وؤ"];
const looseLetters = (pattern: string) =>
  [...pattern].map((letter) => {
    const group = sameLetters.find((letters) => letters.includes(letter));
    return group ? `[${group}]` : letter;
  }).join("");

/** For each word that a shopper typed: the texts of the shop that have it in the shopper's language. */
export const findSourcesOfWords = async (search: string): Promise<string[][]> => {
  const language = getTenantContext()?.language;
  const patterns = searchPatterns(search);
  if (!language) return patterns.map(() => []);
  return Promise.all(patterns.map(async (pattern) => (await TranslationModel.find({ language, text: { $regex: looseLetters(pattern), $options: "i" } }).select("source").limit(500).lean()).map(({ source }) => source)));
};
