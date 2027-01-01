import { countryName, inSentence, isSameCountry } from "./address.js";
import { priceText } from "./habits.js";
import { roundMoney } from "./money.js";

/** Some cities at home, or some other countries. A shop sends to the countries that it has named here, and to its own. */
export type DeliveryZone = {
  name: string;
  cities: string[];
  countries?: string[] | null;
  baseShippingFee: number;
  freeShippingThreshold?: number | null;
  supportsCOD?: boolean | null;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
  estimatedDeliveryDays?: string | null;
  minDeliveryDays?: number | null;
  maxDeliveryDays?: number | null;
};

type DeliverySettings = { deliveryFee?: number | null; freeDeliveryThreshold?: number | null; currencySymbol?: string | null; country?: string | null } | null;

/** "  D.G.   Khan " and "dg khan" are the same city. */
export const normalizeCity = (city: string) => city.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();

// Pure so it can be unit tested without a database — every client store's
// checkout total depends on getting this right.
export const calculateDeliveryFee = (subtotal: number, baseDeliveryFee: number, freeDeliveryThreshold: number) => {
  const normalizedBaseFee = Math.max(0, baseDeliveryFee);
  const normalizedThreshold = Math.max(0, freeDeliveryThreshold);

  if (normalizedThreshold > 0 && subtotal >= normalizedThreshold) {
    return 0;
  }

  return roundMoney(normalizedBaseFee);
};

const deliveryDays = (zone: DeliveryZone) => {
  if (zone.estimatedDeliveryDays) return zone.estimatedDeliveryDays;
  const max = zone.maxDeliveryDays ?? 0;
  if (max <= 0) return "";
  const min = zone.minDeliveryDays ?? 0;
  return min > 0 && min < max ? `${min}-${max} days` : `${max} day${max === 1 ? "" : "s"}`;
};

type Asked = { zones: DeliveryZone[]; settings: DeliverySettings; /** Empty is the country of the shop. */ country?: string; city?: string; subtotal: number };

/** Every country the shop sends to: its own first, then the others by name. */
export const deliveryCountries = ({ zones, settings }: Pick<Asked, "zones" | "settings">) => {
  const home = countryName(settings?.country ?? "");
  const others = new Set(zones.flatMap((zone) => zone.countries ?? []).map(countryName).filter((country) => !isSameCountry(country, home)));
  return [home, ...[...others].sort((one, other) => one.localeCompare(other, "en"))];
};

const moneyIn = (settings: DeliverySettings) => (amount: number) => priceText(settings?.currencySymbol || "Rs", amount);

const orderLimits = (zone: DeliveryZone | undefined, place: string, subtotal: number, money: (amount: number) => string) => {
  if (zone?.minOrderAmount && subtotal < zone.minOrderAmount) return `Orders to ${place} start from ${money(zone.minOrderAmount)}. Please add a little more to your bag.`;
  if (zone?.maxOrderAmount && subtotal > zone.maxOrderAmount) return `Orders to ${place} can be up to ${money(zone.maxOrderAmount)}. Please contact us for a larger order.`;
  return "";
};

export const notSentTo = (country: string) => `We do not deliver to ${inSentence(country)} yet.`;

/** The price for a whole country. What the store promises at home, such as free delivery, does not count there. */
const quoteAbroad = ({ zones, settings, subtotal }: Asked, country: string) => {
  const zone = zones.find((item) => item.countries?.some((name) => isSameCountry(name, country)));
  const freeFrom = zone?.freeShippingThreshold || 0;
  return {
    fee: zone ? calculateDeliveryFee(subtotal, zone.baseShippingFee, freeFrom) : 0,
    cityNeeded: false,
    zoneName: zone?.name ?? null,
    freeFrom,
    cashOnDelivery: zone?.supportsCOD ?? false,
    estimatedDays: zone ? deliveryDays(zone) : "",
    problem: zone ? orderLimits(zone, inSentence(country), subtotal, moneyIn(settings)) : notSentTo(country),
    country,
    isAbroad: true,
    isSentTo: Boolean(zone)
  };
};

/**
 * What delivery costs for one order. At home a city listed in an active zone pays that zone's fee; every other
 * city pays the fee from Settings, so a spelling mistake never stops a sale. Another country pays the fee of
 * its zone, and without one nothing is sent there.
 */
export const quoteDelivery = (asked: Asked) => {
  const { settings, city, subtotal } = asked;
  const home = countryName(settings?.country ?? "");
  if (asked.country?.trim() && !isSameCountry(asked.country, home)) return quoteAbroad(asked, countryName(asked.country));
  const zones = asked.zones.filter((zone) => !zone.countries?.length);
  const wanted = normalizeCity(city ?? "");
  const zone = wanted ? zones.find((item) => item.cities.some((name) => normalizeCity(name) === wanted)) : undefined;
  // A zone without its own amount keeps the promise the store makes on its home page.
  const freeFrom = zone?.freeShippingThreshold || settings?.freeDeliveryThreshold || 0;
  // Until the city is known the fee could be anything, so it is not guessed.
  const cityNeeded = zones.length > 0 && !wanted;

  return {
    fee: cityNeeded ? 0 : calculateDeliveryFee(subtotal, zone?.baseShippingFee ?? settings?.deliveryFee ?? 0, freeFrom),
    cityNeeded,
    zoneName: zone?.name ?? null,
    freeFrom,
    cashOnDelivery: zone?.supportsCOD ?? true,
    estimatedDays: zone ? deliveryDays(zone) : "",
    problem: orderLimits(zone, city?.trim() ?? "", subtotal, moneyIn(settings)),
    country: home,
    isAbroad: false,
    isSentTo: true
  };
};

export type DeliveryQuote = ReturnType<typeof quoteDelivery>;
