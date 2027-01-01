import { priceText } from "./habits.js";

/** Written inside a message, it always shows the amount checkout really uses. Same token as the admin's freeDelivery.ts. */
const freeDeliveryToken = /\{\s*free_delivery\s*\}/gi;

/**
 * Puts the free-delivery amount from Settings into a message. Returns null when the message needs an
 * amount but free delivery is switched off: showing it would promise something checkout does not give.
 */
export const fillFreeDelivery = (text: string, settings: { freeDeliveryThreshold?: number | null; currencySymbol?: string | null } | null) => {
  if (text.search(freeDeliveryToken) === -1) return text;
  const amount = settings?.freeDeliveryThreshold ?? 0;
  if (amount <= 0) return null;
  const shown = priceText(settings?.currencySymbol || "Rs", amount);
  return text.replace(freeDeliveryToken, () => shown);
};

// Same rule as the admin's freeDelivery.ts (a test keeps the two equal).
const amountPattern = /(?:(?:rs\.?|pkr|₨|usd|(?:\b[a-z]{1,2})?\$|£|€|aed|sar|qar|inr|₹|৳|₺|₦|\brm|\br)\s*|(?<=\b(?:over|above|from|orders of)\s))(\d[\d,]*(?:\.\d+)?)(?:\s*(?:rs\.?|pkr|rupees)\b)?/i;

/** True when a message promises free delivery from an amount that checkout does not use. */
export const promisesWrongDelivery = (text: string, freeDeliveryThreshold: number) => {
  if (!/free\s+(?:home\s+)?(?:delivery|shipping)/i.test(text)) return false;
  const amount = amountPattern.exec(text)?.[1];
  return amount !== undefined && Number(amount.replaceAll(",", "")) !== freeDeliveryThreshold;
};
