import { roundMoney } from "./money.js";

export type DeliveryZone = {
  name: string;
  cities: string[];
  baseShippingFee: number;
  freeShippingThreshold?: number | null;
  supportsCOD?: boolean | null;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
  estimatedDeliveryDays?: string | null;
  minDeliveryDays?: number | null;
  maxDeliveryDays?: number | null;
};

type DeliverySettings = { deliveryFee?: number | null; freeDeliveryThreshold?: number | null; currencySymbol?: string | null } | null;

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

/**
 * What delivery costs for one order. A city listed in an active zone pays that zone's fee; every other
 * city pays the fee from Settings, so a spelling mistake never stops a sale.
 */
export const quoteDelivery = ({ zones, settings, city, subtotal }: { zones: DeliveryZone[]; settings: DeliverySettings; city?: string; subtotal: number }) => {
  const wanted = normalizeCity(city ?? "");
  const zone = wanted ? zones.find((item) => item.cities.some((name) => normalizeCity(name) === wanted)) : undefined;
  // A zone without its own amount keeps the promise the store makes on its home page.
  const freeFrom = zone?.freeShippingThreshold || settings?.freeDeliveryThreshold || 0;
  // Until the city is known the fee could be anything, so it is not guessed.
  const cityNeeded = zones.length > 0 && !wanted;
  const money = (amount: number) => `${settings?.currencySymbol || "Rs"} ${new Intl.NumberFormat("en-PK").format(amount)}`;

  let problem = "";
  if (zone?.minOrderAmount && subtotal < zone.minOrderAmount) problem = `Orders to ${city?.trim()} start from ${money(zone.minOrderAmount)}. Please add a little more to your bag.`;
  else if (zone?.maxOrderAmount && subtotal > zone.maxOrderAmount) problem = `Orders to ${city?.trim()} can be up to ${money(zone.maxOrderAmount)}. Please contact us for a larger order.`;

  return {
    fee: cityNeeded ? 0 : calculateDeliveryFee(subtotal, zone?.baseShippingFee ?? settings?.deliveryFee ?? 0, freeFrom),
    cityNeeded,
    zoneName: zone?.name ?? null,
    freeFrom,
    cashOnDelivery: zone?.supportsCOD ?? true,
    estimatedDays: zone ? deliveryDays(zone) : "",
    problem
  };
};

export type DeliveryQuote = ReturnType<typeof quoteDelivery>;
