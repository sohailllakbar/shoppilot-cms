import { currentPrice } from "./salePrices.js";

// Same rule as packages/shared/src/offers.ts in the admin (a test keeps the two equal).
const number = String.raw`(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent\b)`;
const offerPatterns = [
  new RegExp(String.raw`(?<![\d.])${number}\s*(?:off|discount|sale|less|cheaper|reduction)\b`, "gi"),
  new RegExp(String.raw`\b(?:save|off|discount|sale|reduced|flat|up\s?to)\b[^\d%]{0,20}(?<![\d.])${number}(?!\s*(?:cotton|silk|linen|wool|polyester|viscose|lawn|leather|pure|original)\b)`, "gi"),
  new RegExp(String.raw`^\s*[-–−]\s*${number}\s*$`, "gi")
];

/** The biggest discount a text promises, in percent. 0 when it promises none. */
export const promisedPercent = (text: string): number =>
  /^\s*(?:https?:\/\/|\/)\S*\s*$/.test(text) ? 0 : Math.max(0, ...offerPatterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => Number(match[1]))));

/** Parts that are switched off, and names only the owner sees, promise nothing to shoppers. */
export const isShown = ([key, value]: [string, unknown]) => {
  if (key === "internalName") return false;
  const part = value && typeof value === "object" ? (value as { enabled?: unknown; isActive?: unknown; visibility?: { enabled?: unknown } }) : null;
  return !part || (part.enabled !== false && part.isActive !== false && part.visibility?.enabled !== false);
};

/** 15% off Rs 5,900 becomes a neat Rs 5,050, which is 14%. Nobody was promised too much. */
const roundedPrices = 1;

/** The first text that promises more than `most` percent, anywhere in what a page shows. */
export const findTooBigPromise = (content: unknown, most: number): string => {
  if (typeof content === "string") return promisedPercent(content) > (most && most + roundedPrices) ? content.trim() : "";
  if (!content || typeof content !== "object") return "";
  for (const [, value] of Object.entries(content).filter(isShown)) {
    const found = findTooBigPromise(value, most);
    if (found) return found;
  }
  return "";
};

type Price = number | null | undefined;
type DiscountedProduct = { price: number; discountPrice?: Price; variants?: Array<{ price?: Price; discountPrice?: Price; enabled?: boolean | null }> | null };

const percentOff = (price: number, now: number) => (price > 0 && now < price ? Math.round((1 - now / price) * 100) : 0);

/** The biggest discount a shopper can find on these products, rounded as the badge on the photo is. */
export const biggestDiscount = (products: DiscountedProduct[]): number =>
  products.reduce((most, product) => {
    const variants = product.variants?.filter((variant) => variant.enabled !== false) ?? [];
    return Math.max(most, percentOff(product.price, currentPrice(product)), ...variants.map((variant) => percentOff(variant.price ?? product.price, currentPrice(product, variant))));
  }, 0);
