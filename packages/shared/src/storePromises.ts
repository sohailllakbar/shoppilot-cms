import { t, tn } from "./words";
import { inSentence } from "./countries";
import { orWords, transferNames, type PayToAccount } from "./payTo";

/**
 * What the store tells shoppers about delivery and returns. The facts come from Settings and the
 * delivery cities, so the product page can never promise something checkout does not do.
 */

const standardTexts = new Set([
  "Fast delivery options are shown at checkout.",
  "Eligible items can be exchanged according to store policy.",
  "Available payment methods appear during checkout.",
  "Orders are prepared with care and delivered through the store delivery setup.",
  "Orders are prepared with care and delivered through the store delivery setup. Exchange support is available for eligible items.",
  "Exchange and return support is available for eligible items according to store policy.",
  "Delivery and exchange",
  // Every shop once said these, also with rings and creams.
  "Complete the look",
  "Explore pieces selected from the same collection or category.",
  "Follow the product label and handle delicate materials with care."
]);

/** The owner's own words. Empty for the sentences every store was once created with. */
export const ownWords = (text: string | null | undefined) => {
  const trimmed = text?.trim() ?? "";
  return standardTexts.has(trimmed) ? "" : trimmed;
};

export type PublicDeliveryZone = {
  cities: string[];
  /** Other countries the shop sends to. Such a zone has no cities. */
  countries?: string[] | null;
  baseShippingFee: number;
  freeShippingThreshold?: number | null;
  supportsCOD?: boolean | null;
  estimatedDeliveryDays?: string | null;
  minDeliveryDays?: number | null;
  maxDeliveryDays?: number | null;
};

type Rate = { fee: number; freeFrom: number; days: string; cashOnDelivery: boolean };
export type DeliveryRate = Rate & { cities: string[] };
export type AbroadRate = Rate & { countries: string[] };

const cityName = (city: string) => city.replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toUpperCase());

const zoneDays = (zone: PublicDeliveryZone) => {
  if (zone.estimatedDeliveryDays?.trim()) return zone.estimatedDeliveryDays.trim();
  const max = zone.maxDeliveryDays ?? 0;
  if (max <= 0) return "";
  const min = zone.minDeliveryDays ?? 0;
  return min > 0 && min < max ? t("{range} days", { range: `${min}-${max}` }) : tn(max, "{n} day", "{n} days");
};

/** One rate per group of cities, the rest of the country last (no cities). Follows quoteDelivery in the API. */
export const deliveryRates = (settings: { deliveryFee?: number | null; freeDeliveryThreshold?: number | null }, zones: PublicDeliveryZone[]): DeliveryRate[] => {
  const usualFreeFrom = Math.max(0, settings.freeDeliveryThreshold ?? 0);
  const seen = new Set<string>();
  const rates = zones.flatMap((zone) => {
    // A city in two zones pays the first one at checkout.
    const cities = zone.cities.filter((city) => !seen.has(city) && Boolean(seen.add(city)));
    if (!cities.length) return [];
    return [{ cities: cities.map(cityName), fee: Math.max(0, zone.baseShippingFee), freeFrom: zone.freeShippingThreshold || usualFreeFrom, days: zoneDays(zone), cashOnDelivery: zone.supportsCOD ?? true }];
  });
  return [...rates, { cities: [], fee: Math.max(0, settings.deliveryFee ?? 0), freeFrom: usualFreeFrom, days: "", cashOnDelivery: true }];
};

/** One rate per group of other countries. Nothing that the shop promises at home counts there. */
export const abroadRates = (settings: { country?: string | null }, zones: PublicDeliveryZone[]): AbroadRate[] => {
  const seen = new Set([settings.country?.trim() ?? ""]);
  return zones.flatMap((zone) => {
    const countries = (zone.countries ?? []).filter((country) => !seen.has(country) && Boolean(seen.add(country)));
    return countries.length ? [{ countries, fee: Math.max(0, zone.baseShippingFee), freeFrom: zone.freeShippingThreshold || 0, days: zoneDays(zone), cashOnDelivery: zone.supportsCOD ?? false }] : [];
  });
};

/** The amount that makes delivery free in every city that pays for it, or 0 when there is no such one amount. */
export const freeDeliveryFrom = (rates: DeliveryRate[]) => {
  const paid = rates.filter((rate) => rate.fee > 0);
  const from = paid[0]?.freeFrom ?? 0;
  return paid.every((rate) => rate.freeFrom === from) ? from : 0;
};

const abroadSummary = (abroad: AbroadRate[], money: (amount: number) => string) => {
  const [first, ...more] = abroad.flatMap(({ countries }) => countries);
  if (!first) return "";
  const place = more.length ? t("other countries") : inSentence(first);
  const lowest = Math.min(...abroad.map(({ fee }) => fee));
  return ` ${lowest ? t("We also send to {place}, from {price}.", { place, price: money(lowest) }) : t("We also send to {place}.", { place })}`;
};

/** One short line for next to the Add to bag button. */
export const deliverySummary = (rates: DeliveryRate[], money: (amount: number) => string, abroad: AbroadRate[] = []) => `${summaryAtHome(rates, money)}${abroadSummary(abroad, money)}`;

const summaryAtHome = (rates: DeliveryRate[], money: (amount: number) => string) => {
  const fees = rates.map((rate) => rate.fee);
  const lowest = Math.min(...fees);
  const highest = Math.max(...fees);
  if (highest === 0) return t("Free delivery on every order.");
  const freeFrom = freeDeliveryFrom(rates);
  const price = lowest === highest ? money(highest) : t("{lowest} to {highest}, depending on your city", { lowest: lowest === 0 ? t("Free") : money(lowest), highest: money(highest) });
  return `${price}.${freeFrom ? ` ${t("Free on orders of {amount} or more.", { amount: money(freeFrom) })}` : ""}`;
};

/** Empty when the store takes no returns: then nothing about them is said at all. */
export const returnsSummary = (returnDays: number | null | undefined) =>
  returnDays && returnDays > 0 ? tn(returnDays, "Within {n} day after delivery.", "Within {n} days after delivery.") : "";

type PaymentSettings = { cashOnDeliveryEnabled?: boolean; bankTransferEnabled?: boolean; bankTransferDetails?: string; payTo?: PayToAccount[] } | null;

/**
 * The ways a customer can really pay, as the API's payment-methods.ts decides them: bank transfer needs
 * account details, and card is not offered because no payment company is connected.
 */
export const paymentOptions = (settings: PaymentSettings) => [
  ...(settings?.cashOnDeliveryEnabled !== false ? [{ value: "cash_on_delivery", label: t("Cash on delivery") }] : []),
  ...(settings?.bankTransferEnabled === true && settings.bankTransferDetails?.trim() ? [{ value: "bank_transfer", label: orWords(transferNames(settings.payTo)) }] : [])
];

/** Each way by its own name: "Cash on delivery", "Bank transfer", "Easypaisa". */
export const paymentNames = (settings: PaymentSettings) => paymentOptions(settings).flatMap(({ value, label }) => (value === "bank_transfer" ? transferNames(settings?.payTo) : [label]));

/** The same as one part of a sentence. */
export const paymentWords = (settings: PaymentSettings) => orWords(paymentNames(settings).map((name, index) => (index && name === t("Bank transfer") ? t("bank transfer") : name)));
