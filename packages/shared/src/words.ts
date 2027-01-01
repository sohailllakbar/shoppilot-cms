import { inAmerican, isAmerican, localeOf } from "./habits";

/**
 * The store's own words in the shopper's language, such as "Add to bag". The English text is the name of
 * each word, so the code stays easy to read, and a word that is missing in a list is shown in English.
 * What the owner writes (products, banners, pages) is translated by the API instead.
 */
export type Forms = Partial<Record<Intl.LDMLPluralRule, string>>;
export type WordList = Record<string, string | Forms>;
export type Words = { language: string; isRtl: boolean; list: WordList; /** Where the shop is: London and New York write days and words in two ways. */ country?: string };
type Values = Record<string, string | number>;

// The admin only sets the country, so the parts that it shares with the store stay English there.
let readWords: () => Words | undefined = () => undefined;
/** In a browser there is one language for the whole page. The store's web server draws several at once. */
export const setWords = (read: typeof readWords) => {
  readWords = read;
};

export const isRtl = () => readWords()?.isRtl ?? false;
export const wordsLanguage = () => readWords()?.language ?? "en";
export const shopCountry = () => readWords()?.country ?? "";
/**
 * For our own texts that stand in no list, which is every text of the admin: "colour" in London is "color" in New York.
 * In front of a template, say`Remove colour ${name}`, it leaves the values alone. They are the words of an owner.
 */
export const say = (text: string | TemplateStringsArray, ...values: unknown[]): string => {
  const here = isAmerican(shopCountry()) ? inAmerican : (part: string) => part;
  return typeof text === "string" ? here(text) : text.map((part, index) => `${here(part)}${index < values.length ? String(values[index]) : ""}`).join("");
};

// Between these two marks a price or an English name keeps its own direction inside a sentence from right to left.
const apart = (value: string) => `\u2068${value}\u2069`;

/** For a phone number, or "-Rs 200": written from left to right in every language. */
export const ltr = (text: string) => (isRtl() && text ? `\u2066${text}\u2069` : text);

const fill = (text: string, values: Values | undefined, marks: boolean) =>
  values ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? (marks ? apart(String(values[name])) : String(values[name])) : whole)) : text;

const pick = (found: string | Forms | undefined, count: number, language: string) =>
  typeof found === "object" ? found[new Intl.PluralRules(language).select(count)] ?? found.other : found;

const isWord = (found: unknown): found is string | Forms => typeof found === "string" || (typeof found === "object" && found !== null);
/** Owners also write "black" where the list has "Black". */
const findWord = (list: WordList, text: string) => [list[text], list[text.charAt(0).toUpperCase() + text.slice(1)]].find(isWord);

/** What the owner's own texts are in the shopper's language, as they come with the answers of the API. */
export const learnWords = (list: Record<string, string> | undefined) => {
  const words = readWords();
  if (words && list) Object.assign(words.list, list);
};

/** The text of an owner, only when the list has exactly this one. */
export const knownText = (text: string) => {
  const found = readWords()?.list[text];
  return typeof found === "string" ? found : text;
};

/** t("Your bag"), or with values: t("Only {count} left", { count: 3 }). */
export const t = (text: string, values?: Values): string => {
  const words = readWords();
  if (!words) return fill(text, values, false);
  const found = findWord(words.list, text);
  return fill((typeof found === "object" ? found.other : found) ?? text, values, words.isRtl);
};

/** For what is counted: tn(count, "{n} item", "{n} items"). A list can hold every form that its language has. */
export const tn = (count: number, one: string, many: string, values?: Values): string => {
  const words = readWords();
  const all = { n: new Intl.NumberFormat("en").format(count), ...values };
  const found = words && pick(words.list[many], count, words.language);
  return found ? fill(found, all, words.isRtl) : fill(count === 1 ? one : many, all, words?.isRtl ?? false);
};

/** The API writes "the United Kingdom" where the list has "United Kingdom". */
const withoutArticle = (value: string) => (t(value) === value && value.startsWith("the ") ? t(value.slice(4)) : t(value));

/** A message that the API has already filled in, such as "Only 3 left of Silk scarf". */
export const tMessage = (message: string): string => {
  const words = readWords();
  if (!words || findWord(words.list, message)) return t(message);
  // The sentence with the most words of its own is the right one, when several would fit.
  const sentences = Object.keys(words.list).filter((text) => /\{\w+\}/.test(text)).sort((one, other) => other.replace(/\{\w+\}/g, "").length - one.replace(/\{\w+\}/g, "").length);
  for (const text of sentences) {
    const names = [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name!);
    const parts = text.split(/\{\w+\}/);
    if (!/[a-z]{3}/i.test(parts.join(""))) continue;
    const values = message.match(new RegExp(`^${parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+?)")}$`));
    if (values) return t(text, Object.fromEntries(names.map((name, index) => [name, withoutArticle(values[index + 1]!)])));
  }
  return message;
};

/** The same for parts that are not text, such as a link inside a sentence: the text cut at its names. */
export const wordParts = (text: string): Array<{ text: string } | { name: string }> =>
  t(text)
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((part) => (/^\{\w+\}$/.test(part) ? { name: part.slice(1, -1) } : { text: part }));

export const dateLanguage = () => (wordsLanguage() === "en" ? localeOf(shopCountry()) : `${wordsLanguage()}-u-nu-latn-ca-gregory`);
/** For a day with the whole name of its month: the shops in Pakistan write it as in London. */
export const dayLanguage = () => (dateLanguage() === "en-PK" ? "en-GB" : dateLanguage());
/** Dates in the shopper's language, with the digits that prices have too. */
export const formatDate = (value: string | number | Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(dateLanguage(), options).format(new Date(value));

/** "Red, blue and green", or with "or", in the shopper's language. */
export const joinWords = (parts: string[], type: "conjunction" | "disjunction" = "conjunction") => new Intl.ListFormat(wordsLanguage() !== "en" ? wordsLanguage() : isAmerican(shopCountry()) ? "en-US" : "en-GB", { style: "long", type }).format(parts);

/** A plain list: "Cotton, silk". Urdu and Arabic have a comma of their own. */
export const listWords = (parts: string[]) => parts.join(isRtl() ? "\u060c " : ", ");
