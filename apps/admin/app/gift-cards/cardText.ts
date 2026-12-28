import type { ShopLanguage } from "@shoppilot/shared";
import { helloTo, sayIn } from "../lib/shopperWords";
import type { GiftCard, GiftCardKind, GiftCardMove, GiftCardRow } from "./types";

/** The words for a card that has no name on it. */
export const kindName: Record<GiftCardKind, string> = { sold: "Sold", present: "A present from you", return: "Credit for a return" };

/** What the shop reads about a card. A day is written in the time of the shop, so `day` does it. */
export const cardState = ({ state, left, amount, validUntil }: Pick<GiftCardRow, "state" | "left" | "amount" | "validUntil">, day: (value: string) => string): { text: string; tone: string } => {
  if (state === "stopped") return { text: "Stopped", tone: "text-red-300" };
  if (state === "empty") return { text: "All spent", tone: "text-zinc-400" };
  if (state === "expired") return { text: `Ended on ${validUntil ? day(validUntil) : ""}`, tone: "text-amber-300" };
  return { text: validUntil ? `Until ${day(validUntil)}` : left < amount ? "Partly spent" : "Nothing spent yet", tone: "text-emerald-300" };
};

/** Why the money on a card moved. The number of the order comes after it, as a link. */
export const moveText = ({ kind, amount, order }: Pick<GiftCardMove, "kind" | "amount" | "order">) => {
  if (kind === "start") return "The card was made";
  if (kind === "used") return order ? "Paid for" : "Used";
  if (kind === "back") return order ? "Came back from" : "Came back";
  return amount > 0 ? "You added something" : "You took something off";
};

type MessageAbout = { storeName: string; formatMoney: (value: number) => string; language: ShopLanguage; link: string; until: string };

/** The ready WhatsApp message. The owner reads it, and can change it, before sending. */
export const giftCardMessage = (card: Pick<GiftCard, "name" | "kind" | "left" | "message"> & { code: string }, { storeName, formatMoney, language, link, until }: MessageAbout) => {
  const say = sayIn(language);
  const amount = { amount: formatMoney(card.left) };
  return [
    `${helloTo(card.name, storeName, say)} ${card.kind === "return" ? say("We have given you {amount} as credit.", amount) : say("Here is a gift card for you, with {amount} on it.", amount)}`,
    ...(card.message.trim() ? ["", `“${card.message.trim()}”`] : []),
    "",
    say("Open it here: {link}", { link }),
    say("Or type this code at the checkout: {code}", { code: card.code }),
    `${say("What you do not spend stays on it.")}${until ? ` ${say("You can use it until {date}.", { date: until })}` : ""}`
  ].join("\n");
};
