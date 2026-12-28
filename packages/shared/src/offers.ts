// "40% off", "save up to 30 percent", "Flat 50%", or a badge with only "-30%". Not "100% cotton".
const number = String.raw`(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent\b)`;
const offerPatterns = [
  new RegExp(String.raw`(?<![\d.])${number}\s*(?:off|discount|sale|less|cheaper|reduction)\b`, "gi"),
  new RegExp(String.raw`\b(?:save|off|discount|sale|reduced|flat|up\s?to)\b[^\d%]{0,20}(?<![\d.])${number}(?!\s*(?:cotton|silk|linen|wool|polyester|viscose|lawn|leather|pure|original)\b)`, "gi"),
  new RegExp(String.raw`^\s*[-–−]\s*${number}\s*$`, "gi")
];

/** The biggest discount a text promises, in percent. 0 when it promises none. The API has the same rule (utils/offers.ts). */
export const promisedPercent = (text: string): number =>
  /^\s*(?:https?:\/\/|\/)\S*\s*$/.test(text) ? 0 : Math.max(0, ...offerPatterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => Number(match[1]))));

/** Parts that are switched off, and names only the owner sees, promise nothing to shoppers. */
const isShown = ([key, value]: [string, unknown]) => {
  if (key === "internalName") return false;
  const part = value && typeof value === "object" ? (value as { enabled?: unknown; isActive?: unknown; visibility?: { enabled?: unknown } }) : null;
  return !part || (part.enabled !== false && part.isActive !== false && part.visibility?.enabled !== false);
};

/** The biggest promise anywhere in a section, a banner or a list of texts. */
export const biggestPromise = (content: unknown): { text: string; percent: number } | null => {
  const best = { text: "", percent: 0 };
  const read = (value: unknown) => {
    if (typeof value === "string") {
      const percent = promisedPercent(value);
      if (percent > best.percent) Object.assign(best, { text: value.trim(), percent });
    } else if (value && typeof value === "object") Object.entries(value).filter(isShown).forEach(([, part]) => read(part));
  };
  if (isShown(["", content])) read(content);
  return best.percent ? best : null;
};

/** What the store really gives now: the biggest reduced price, and the best code. */
export type RealOffers = { products: number; codes: number };

/** 15% off Rs 5,900 becomes a neat Rs 5,050, which is 14%. Nobody was promised too much. */
const roundedPrices = 1;

/** What is true instead, for after a "but". Empty when it is true. */
export const offerProblem = (percent: number, real: RealOffers | null | undefined): string => {
  const most = real ? Math.max(real.products, real.codes) : 0;
  if (!real || percent <= (most && most + roundedPrices)) return "";
  if (!most) return "nothing in your store is reduced now";
  return `the biggest discount in your store is ${most}%${real.codes > real.products ? ", with a code" : ""}`;
};
