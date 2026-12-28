import type { ShopLanguage } from "@shoppilot/shared";
import { helloTo, sayIn, type Say } from "../lib/shopperWords";

export type DayMessageKind = "refill" | "thanks" | "review";

type Item = { slug: string; name: string };
type MessageParts = {
  kind: DayMessageKind;
  customerName: string;
  storeName: string;
  items: Item[];
  /** Which order of theirs it was. */
  number: number;
  /** Where they say how it is, or where they order again. */
  link: string;
  code?: { code: string; off: string } | null;
  language?: ShopLanguage;
};

/** 1st, 2nd, 3rd, 4th, 11th, 21st */
export const ordinal = (number: number) => {
  const lastTwo = number % 100;
  const ending = lastTwo >= 11 && lastTwo <= 13 ? "th" : ["th", "st", "nd", "rd"][number % 10] ?? "th";
  return `${number}${ending}`;
};

/** "Rose Cream", "Rose Cream and Soap", "Rose Cream and 2 more" */
export const namesText = (items: Item[], say: Say = sayIn()) => {
  const [first, second] = items;
  if (!first) return say("your order");
  if (!second) return first.name;
  return items.length === 2 ? say("{first} and {second}", { first: first.name, second: second.name }) : say("{first} and {count} more", { first: first.name, count: items.length - 1 });
};

/** Everybody must be able to say no, in every message. */
export const sayNoLine = "You do not want messages like this? Just tell us.";

/** One kind message. The owner reads it in WhatsApp, and can change it, before anything is sent. */
export const dayMessage = ({ kind, customerName, storeName, items, number, link, code, language = "en" }: MessageParts) => {
  const say = sayIn(language);
  const hello = helloTo(customerName, storeName, say);
  const product = namesText(items, say);
  const parts = {
    review: [`${hello} ${say(items.length === 1 ? "We hope you like your {product}. Thank you for your order!" : "We hope you like {product}. Thank you for your order!", { product })}`, say("How is it? A few stars take half a minute, and they help other people to choose: {link}", { link }), say("Is something not right? Then please write back, and we help you.")],
    thanks: [`${hello} ${number > 1 ? say("This was your {number} order with us. Thank you so much! It means a lot to us.", { number: language === "en" ? ordinal(number) : number }) : say("Thank you for your order. Thank you so much! It means a lot to us.")}`, code ? say("A small thank-you: with the code {code} you get {off} off your next order. {link}", { ...code, link }) : ""],
    refill: [`${hello} ${say("Your {product} should be nearly empty by now.", { product })}`, say("You can order again here: {link}", { link }), code ? say("With the code {code} you get {off} off.", code) : ""]
  };
  return [...parts[kind], say(sayNoLine)].filter(Boolean).join("\n\n");
};

/** The page that a message leads to. */
export const pageOf = (kind: DayMessageKind, rateCode: string, items: Item[]) =>
  kind === "review" ? `/rate/${rateCode}` : kind === "refill" && items.length === 1 && items[0]!.slug ? `/products/${items[0]!.slug}` : "/products";
