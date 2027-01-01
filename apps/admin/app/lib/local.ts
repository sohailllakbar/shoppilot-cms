import { dayLanguage, habitsOf, hasLargePrices, isAmerican, paysAtTheDoor, setWords, shopCountry, wearsEastern } from "@shoppilot/shared";
import { us } from "@shoppilot/shared/words/us";
import { getStoredCountry } from "./auth";

const wordsIn = (country: string | undefined) => ({ language: "en", isRtl: false, list: isAmerican(country) ? { ...us } : {}, country });
let known = wordsIn(undefined);

/**
 * Days, examples and our own words are the ones of the country of the store. It is read from the stored sign-in
 * each time, because a page puts its words together before its guard has looked who is there. Whoever runs the
 * platform has no store, and so no country.
 */
setWords(() => {
  const country = getStoredCountry();
  if (country !== known.country) known = wordsIn(country);
  return known;
});

/** A day or an hour, as people write it where the shop is. */
export const writeDate = (value: string | number | Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(dayLanguage(), options).format(new Date(value));

/** For examples: the cities, the tax and the phone numbers that everybody there knows. */
export const here = () => habitsOf(shopCountry());
/** The same where clothes or amounts are the example. */
export const isEasternHere = () => wearsEastern(shopCountry());
/** Elsewhere an example with cash on delivery makes no sense to anybody. */
export const paysAtTheDoorHere = () => paysAtTheDoor(shopCountry());
export const examplePrice = (large: number, small: number) => (hasLargePrices(shopCountry()) ? large : small);
