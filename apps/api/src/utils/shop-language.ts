/** The languages a store can be read in. Same list as packages/shared/src/languages.ts. */
export const shopLanguageCodes = ["en", "ur", "ar"] as const;

export type ShopLanguage = (typeof shopLanguageCodes)[number];

export const readLanguage = (value: unknown): ShopLanguage | null => {
  const code = typeof value === "string" ? value.trim().toLowerCase().split(/[-_]/)[0] : "";
  return shopLanguageCodes.find((each) => each === code) ?? null;
};

/** Null when the shop has one language only. */
export const secondLanguageOf = (settings: { language?: string | null; secondLanguage?: string | null } | null | undefined) => {
  const second = readLanguage(settings?.secondLanguage);
  return second === (readLanguage(settings?.language) ?? "en") ? null : second;
};
