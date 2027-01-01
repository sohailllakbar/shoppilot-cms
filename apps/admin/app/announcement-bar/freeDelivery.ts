import { priceText } from "@shoppilot/shared";

/** Shows the free-delivery amount from Settings inside a message. The API fills it in for customers (utils/free-delivery.ts). */
export const freeDeliveryToken = "{free_delivery}";
const tokenPattern = /\{\s*free_delivery\s*\}/gi;

export type FreeDeliverySettings = { freeDeliveryThreshold: number; currencySymbol: string };

export const formatFreeDelivery = (settings: FreeDeliverySettings) =>
  priceText(settings.currencySymbol || "Rs", settings.freeDeliveryThreshold);

export const usesFreeDelivery = (text: string) => text.search(tokenPattern) !== -1;

/** The message as customers read it. */
export const fillFreeDelivery = (text: string, settings: FreeDeliverySettings | null) =>
  settings && settings.freeDeliveryThreshold > 0 ? text.replace(tokenPattern, () => formatFreeDelivery(settings)) : text;

// An amount with its currency, such as "Rs. 3000" or "PKR 3,000", or a bare number after "over", "above" or "from".
const amountPattern = /(?:(?:rs\.?|pkr|₨|usd|(?:\b[a-z]{1,2})?\$|£|€|aed|sar|qar|inr|₹|৳|₺|₦|\brm|\br)\s*|(?<=\b(?:over|above|from|orders of)\s))(\d[\d,]*(?:\.\d+)?)(?:\s*(?:rs\.?|pkr|rupees)\b)?/i;

/** The amount a message promises free delivery from, when that is not what checkout does. */
export const wrongFreeDeliveryAmount = (text: string, settings: FreeDeliverySettings | null) => {
  if (!settings || !/free\s+(?:home\s+)?(?:delivery|shipping)/i.test(text)) return null;
  const match = amountPattern.exec(text);
  if (!match?.[1]) return null;
  return Number(match[1].replaceAll(",", "")) === settings.freeDeliveryThreshold ? null : match[0].trim();
};

export const withSettingsAmount = (text: string) => text.replace(amountPattern, () => freeDeliveryToken);
