/** The languages a shop can have. `name` is how its own readers call it. */
export const shopLanguages = {
  en: { name: "English", inEnglish: "English", isRtl: false },
  ur: { name: "اردو", inEnglish: "Urdu", isRtl: true },
  ar: { name: "العربية", inEnglish: "Arabic", isRtl: true }
} as const;

export type ShopLanguage = keyof typeof shopLanguages;

export const readLanguage = (value: unknown): ShopLanguage | null => {
  const code = typeof value === "string" ? value.trim().toLowerCase().split(/[-_]/)[0]! : "";
  return code in shopLanguages ? (code as ShopLanguage) : null;
};

export type LanguageSettings = { language?: string; secondLanguage?: string };

/** Another first language, such as French, keeps the words of the store in English. */
export const languagesOf = (settings: LanguageSettings | undefined): { main: ShopLanguage; second: ShopLanguage | null } => {
  const main = readLanguage(settings?.language) ?? "en";
  const second = readLanguage(settings?.secondLanguage);
  return { main, second: second === main ? null : second };
};

/** The second language is the first part of an address: "/ur/products" is "/products" in Urdu. */
export const splitLanguage = (path: string): { prefix: ShopLanguage | null; path: string } => {
  const [, first = "", ...rest] = path.split("/");
  return first in shopLanguages ? { prefix: first as ShopLanguage, path: `/${rest.join("/")}` } : { prefix: null, path };
};
