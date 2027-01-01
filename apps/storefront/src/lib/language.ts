import { isAmerican, languagesOf, localeOf, readLanguage, setWords, shopLanguages, splitLanguage, type LanguageSettings, type ShopLanguage, type WordList, type Words } from "@shoppilot/shared";

/** What the store's web server or this browser shows a page in. */
export type PageLanguage = {
  code: ShopLanguage;
  /** "/ur" in front of every address, or "" for the shop's first language. */
  prefix: string;
  /** The other language of the shop, for the button that changes it. */
  other: { code: ShopLanguage; prefix: string } | null;
  /** Where the shop is. English is not the same in every country. */
  country?: string;
};

/** The first part of the address counts only when the shop has that language. Without the settings, such as in an outage, it is believed. */
export const readPageLanguage = (path: string, settings: (LanguageSettings & { country?: string }) | undefined): PageLanguage => {
  const { prefix } = splitLanguage(path);
  const { main, second } = languagesOf(settings ?? { secondLanguage: prefix ?? "" });
  const isSecond = second !== null && prefix === second;
  return {
    code: isSecond ? second : main,
    prefix: isSecond ? `/${second}` : "",
    other: second === null ? null : isSecond ? { code: main, prefix: "" } : { code: second, prefix: `/${second}` },
    ...(settings?.country ? { country: settings.country } : {})
  };
};

/** The list that a page needs, by the name of its file. English is in the code already, as people write it outside America. */
export const wordFileOf = ({ code, country }: Pick<PageLanguage, "code" | "country">) => (code !== "en" ? code : isAmerican(country) ? "us" : null);

/** Nobody downloads a list that the page does not need. */
const wordListFiles = {
  us: () => import("@shoppilot/shared/words/us").then(({ us }) => us),
  ur: () => import("@shoppilot/shared/words/ur").then(({ ur }) => ur),
  ar: () => import("@shoppilot/shared/words/ar").then(({ ar }) => ar)
} satisfies Record<string, () => Promise<WordList>>;

export const loadWords = async ({ code, country }: PageLanguage): Promise<Words | undefined> => {
  const file = wordFileOf({ code, country });
  // Days are written as in Pakistan when nothing else is known.
  if (!file && localeOf(country) === localeOf()) return undefined;
  return { language: code, isRtl: shopLanguages[code].isRtl, list: file ? await wordListFiles[file]() : {}, country };
};

const mainLanguage: PageLanguage = { code: "en", prefix: "", other: null };
let readLanguageNow: () => PageLanguage | undefined = () => undefined;

/** In a browser it stays the same as long as the page is open: another language is another address, which is loaded anew. */
export const setPageLanguage = (language: () => PageLanguage | undefined, words: () => Words | undefined) => {
  readLanguageNow = language;
  setWords(words);
};

export const pageLanguage = () => readLanguageNow() ?? mainLanguage;

/** Another first language, such as French, has its own code although the words of the store are English then. */
export const htmlLanguage = ({ code, prefix }: Pick<PageLanguage, "code" | "prefix">, first = "") => (!prefix && !readLanguage(first) && /^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(first) ? first : code);

/** The same page in each language, for search engines. */
export const languageLinks = (origin: string, path: string, { code, prefix, other }: PageLanguage) => {
  if (!other) return [];
  const all = [{ code, prefix }, other].map((language) => ({ language: language.code as string, prefix: language.prefix, href: `${origin}${language.prefix}${language.prefix && path === "/" ? "" : path}` }));
  return [...all, { ...all.find((language) => !language.prefix)!, language: "x-default" }].map(({ language, href }) => ({ language, href }));
};

/** Only the second language is asked for: without it the API answers in the words the owner wrote first. */
export const inLanguage = (path: string, { code, prefix } = pageLanguage()) => (prefix ? `${path}${path.includes("?") ? "&" : "?"}_lang=${code}` : path);

export const withoutLanguage = (path: string) => (pageLanguage().prefix ? splitLanguage(path).path : path);

/** For an address that leaves the page, such as one that is shared. Links inside the store get the language from the router. */
export const pageAddress = (path: string) => (path === "/" ? pageLanguage().prefix || "/" : `${pageLanguage().prefix}${path}`);

/** For an address that the owner wrote, which can also lead to another website. */
export const inThisLanguage = (address: string) => (/^\/(?!\/)/.test(address) ? pageAddress(address) : address);
