import { dayLanguage, habitsOf, hasLargePrices, isAmerican, setWords, shopCountry, wearsEastern } from "@shoppilot/shared";
import { us } from "@shoppilot/shared/words/us";

let words: Parameters<typeof setWords>[0] = () => undefined;
setWords(() => words());

/** From here on days, examples and our own words are the ones of this country. Nobody's country is the admin of the platform. */
export const learnCountry = (country: string | undefined) => {
  if (country === shopCountry()) return;
  const known = { language: "en", isRtl: false, list: isAmerican(country) ? { ...us } : {}, country };
  words = () => known;
};

/** A day or an hour, as people write it where the shop is. */
export const writeDate = (value: string | number | Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(dayLanguage(), options).format(new Date(value));

/** For examples: the cities, the tax and the phone numbers that everybody there knows. */
export const here = () => habitsOf(shopCountry());
/** The same where clothes or amounts are the example. */
export const isEasternHere = () => wearsEastern(shopCountry());
export const examplePrice = (large: number, small: number) => (hasLargePrices(shopCountry()) ? large : small);
