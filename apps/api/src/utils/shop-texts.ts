import { createHash } from "node:crypto";
import type { ShopLanguage } from "./shop-language.js";
import { standardWords } from "./standard-words.js";

/** The store shows a text under these names. Same rule as packages/shared/src/answerWords.ts; a test compares them. */
export const shownKeys = /^(?:name|title|subtitle|text|heading|subheading|eyebrow|label|description|excerpt|question|answer|content|note|caption|message|badge|alt|items|lines|trust|words)$|(?:Title|Text|Label|Description|Eyebrow|Message|Tagline|Note|Heading|Subtitle|Alt)$/;

/** What a shopper chooses from keeps its words in the answer, because it goes back with the order. Of these only some parts are shown. */
const partsOf: Record<string, RegExp> = {
  options: /^(?:name|label)$/,
  attributes: /^(?:label|value)$/,
  personalText: /^(?:label|hint)$/,
  sizeChart: /^(?:columns|size|note)$/
};
const shownLists = new Set(["sizes", "colors", "tags", "cities", "estimatedDeliveryDays", "topic", "topics"]);
const neverShown = new Set(["variants", "selectedOptions", "payTo", "history", "draft", "socialLinks", "metaKeywords"]);

const notWords = /^(?:https?:|\/|#[\da-f]{3,8}$|data:|[\da-f]{24}$|\d{4}-\d\d-\d\dT|\S+@\S+$)/i;
/** "XL", "42 EU", "250 ml": the same for everybody. */
const isMeasure = /^(?:[\d.,/×x\s-]*(?:[X\d]{0,3}[SML]|cm|mm|m|ml|l|g|kg|mg|in|inch|oz|w|v|mah|gb|tb|k|eu|uk|us|["'″%])?)$/i;

export type ShopText = { field: string; text: string };

/** Every text in a record that a shopper gets to see, with the name of its field. */
export const textsOf = (record: unknown): ShopText[] => {
  const found: ShopText[] = [];
  const read = (node: unknown, field: string, isShown: boolean, parts: RegExp | null): void => {
    if (typeof node === "string") {
      const text = node.trim();
      if (isShown && /\p{L}/u.test(text) && !notWords.test(text) && !isMeasure.test(text)) found.push({ field, text: node });
    } else if (Array.isArray(node)) {
      for (const item of node) read(item, field, isShown, parts);
    } else if (node && typeof node === "object") {
      for (const [name, item] of Object.entries(node)) {
        if (neverShown.has(name)) continue;
        const inside = partsOf[name] ?? parts;
        read(item, name, shownLists.has(name) || (parts ?? shownKeys).test(name), inside);
      }
    }
  };
  // As it is saved: ids and dates turn into plain text here, and are left out.
  read(JSON.parse(JSON.stringify(record ?? null)), "", false, null);
  return found;
};

/** False for what the store's own lists already have, and for what is written in that language already. */
export const needsWriting = (text: string, language: ShopLanguage): boolean => {
  if (language === "en") return /[\u0600-\u06ff]/.test(text);
  return /[a-z]/i.test(text) && !standardWords.has(text.trim());
};

export const textKey = (source: string): string => createHash("sha1").update(source).digest("base64url");
