import { roundMoney } from "./money.js";

export const maxCardLetters = 250;

type GiftSettings = { giftsEnabled?: boolean | null; giftWrapEnabled?: boolean | null; giftWrapPrice?: number | null } | null | undefined;
export type AskedGift = { wrap?: boolean; message?: string } | null | undefined;
export type Gift = { isWrapped: boolean; message: string; price: number };

/** What will stand on the card: the shopper's own lines, without invisible signs that could turn the text around. */
const cardWords = (text = "") =>
  text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u202a-\u202e\u2066-\u2069]|(?!\n)\p{Cc}/gu, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The gift as this shop offers it now. The price comes from the settings, never from the browser. */
export const readGift = (settings: GiftSettings, asked: AskedGift): Gift | null => {
  if (!asked || !settings?.giftsEnabled) return null;
  const isWrapped = Boolean(asked.wrap && settings.giftWrapEnabled);
  return { isWrapped, message: cardWords(asked.message), price: isWrapped ? roundMoney(Math.max(0, settings.giftWrapPrice ?? 0)) : 0 };
};
