/** The languages a store can be read in. Same list as packages/shared/src/languages.ts. */
export const shopLanguageCodes = ["en", "ur", "ar"] as const;

export type ShopLanguage = (typeof shopLanguageCodes)[number];

export const readLanguage = (value: unknown): ShopLanguage | null => {
  const code = typeof value === "string" ? value.trim().toLowerCase().split(/[-_]/)[0] : "";
  return shopLanguageCodes.find((each) => each === code) ?? null;
};

type LanguageSettings = { language?: string | null; secondLanguage?: string | null } | null | undefined;

/** Null when the shop has one language only. */
export const secondLanguageOf = (settings: LanguageSettings) => {
  const second = readLanguage(settings?.secondLanguage);
  return second === (readLanguage(settings?.language) ?? "en") ? null : second;
};

/**
 * How to write to somebody who used the shop in this language: the language, and what stands in front of an
 * address of the shop. The first language counts when the owner has taken the second one away since.
 */
export const languageFor = (settings: LanguageSettings, wanted: string | null | undefined) => {
  const second = secondLanguageOf(settings);
  return second && readLanguage(wanted) === second ? { language: second, prefix: `/${second}` } : { language: readLanguage(settings?.language) ?? "en", prefix: "" };
};
