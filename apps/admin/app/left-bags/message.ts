import type { ShopLanguage } from "@shoppilot/shared";
import { helloTo, sayIn, type Say } from "../lib/shopperWords";

type LeftItem = { name: string; quantity: number; selectedOptions?: Array<{ valueLabel: string }> };
type MessageParts = { customerName: string; storeName: string; items: LeftItem[]; link: string; code?: { code: string; off: string } | null; language?: ShopLanguage };

/** "Lawn Suit (M)", or "Lawn Suit (M) and 2 more". */
export const leftItemsText = (items: LeftItem[], say: Say = sayIn()) => {
  const [first] = items;
  if (!first) return "";
  const chosen = first.selectedOptions?.map(({ valueLabel }) => valueLabel).filter(Boolean).join(", ");
  const others = items.reduce((sum, { quantity }) => sum + quantity, 0) - 1;
  const name = `${first.name}${chosen ? ` (${chosen})` : ""}`;
  return others > 0 ? say("{first} and {count} more", { first: name, count: others }) : name;
};

/** A kind first message. The owner reads it in WhatsApp, and can change it, before anything is sent. */
export const leftBagMessage = ({ customerName, storeName, items, link, code, language }: MessageParts) => {
  const say = sayIn(language);
  return [
    `${helloTo(customerName, storeName, say)} ${say("You left something in your bag: {product}.", { product: leftItemsText(items, say) })}`,
    code ? say("With the code {code} you get {off} off.", code) : "",
    say("It is still there for you: {link}", { link }),
    say("Do you have a question about it? Just write back.")
  ]
    .filter(Boolean)
    .join("\n\n");
};
