import { isRtl, knownText, t } from "./words";

/**
 * Puts the shopper's language into an answer of the API, for the texts that the owner wrote. The answer keeps
 * its original words where the shop reads them again: a size goes back to the API with the bag, and an order is
 * read by the owner. Those are translated with t() at the place where they are shown.
 */
export const shownKeys = /^(?:name|title|subtitle|text|heading|subheading|eyebrow|label|description|excerpt|question|answer|content|note|caption|message|badge|alt|items|lines|trust|words)$|(?:Title|Text|Label|Description|Eyebrow|Message|Tagline|Note|Heading|Subtitle|Alt)$/;
export const keepsItsWords = new Set(["options", "variants", "attributes", "selectedOptions", "personalText", "sizeChart", "colors", "gift", "payTo"]);

/**
 * A text that nobody has put into the shopper's language yet is still English, on a page that is read from the
 * right. Without a mark at its ends, the full stop would stand in front of the sentence.
 */
const leftToRightMark = "\u200e";
const withMarks = (text: string) =>
  /[a-z]/i.test(text) && !/[\u0590-\u08ff<>]|^(?:https?:|\/)/i.test(text)
    ? text.split("\n").map((line) => `${/^[a-z\s]/i.test(line) ? "" : leftToRightMark}${line}${/[a-z\s]$/i.test(line) ? "" : leftToRightMark}`).join("\n")
    : text;

/** An order keeps "Silk scarf (free gift)" as the name of what came along for nothing. */
const freeGift = " (free gift)";

const shown = (text: string): string => {
  if (text.endsWith(freeGift)) return t("{name} (free gift)", { name: shown(text.slice(0, -freeGift.length)) });
  const known = knownText(text);
  return isRtl() ? withMarks(known) : known;
};

const change = (node: unknown, isShown: boolean): void => {
  if (Array.isArray(node)) {
    node.forEach((item: unknown, index) => {
      if (typeof item !== "string") change(item, isShown);
      else if (isShown) node[index] = shown(item);
    });
  } else if (node && typeof node === "object") {
    for (const [key, item] of Object.entries(node)) {
      if (keepsItsWords.has(key)) continue;
      if (typeof item !== "string") change(item, shownKeys.test(key));
      else if (shownKeys.test(key)) (node as Record<string, unknown>)[key] = shown(item);
    }
  }
};

/** Changes the answer itself, so only give it one that nobody else is using. */
export const inShopperLanguage = <TAnswer>(answer: TAnswer): TAnswer => {
  change(answer, false);
  return answer;
};
