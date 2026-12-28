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
};

/** 1st, 2nd, 3rd, 4th, 11th, 21st */
export const ordinal = (number: number) => {
  const lastTwo = number % 100;
  const ending = lastTwo >= 11 && lastTwo <= 13 ? "th" : ["th", "st", "nd", "rd"][number % 10] ?? "th";
  return `${number}${ending}`;
};

/** "Rose Cream", "Rose Cream and Soap", "Rose Cream and 2 more" */
export const namesText = (items: Item[]) => {
  const [first, second] = items;
  if (!first) return "your order";
  if (!second) return first.name;
  return items.length === 2 ? `${first.name} and ${second.name}` : `${first.name} and ${items.length - 1} more`;
};

/** Everybody must be able to say no, in every message. */
export const sayNoLine = "You do not want messages like this? Just tell us.";

/** One kind message. The owner reads it in WhatsApp, and can change it, before anything is sent. */
export const dayMessage = ({ kind, customerName, storeName, items, number, link, code }: MessageParts) => {
  const hello = `Hello ${customerName.trim().split(/\s+/)[0] || "there"}, this is ${storeName}.`;
  const names = namesText(items);
  const parts = {
    review: [`${hello} We hope you like ${items.length === 1 ? `your ${names}` : names}. Thank you for your order!`, `How is it? A few stars take half a minute, and they help other people to choose: ${link}`, "Is something not right? Then please write back, and we help you."],
    thanks: [`${hello} ${number > 1 ? `This was your ${ordinal(number)} order with us.` : "Thank you for your order."} Thank you so much! It means a lot to us.`, code ? `A small thank-you: with the code ${code.code} you get ${code.off} off your next order. ${link}` : ""],
    refill: [`${hello} Your ${names} should be nearly empty by now.`, `You can order again here: ${link}`, code ? `With the code ${code.code} you get ${code.off} off.` : ""]
  };
  return [...parts[kind], sayNoLine].filter(Boolean).join("\n\n");
};

/** The page that a message leads to. */
export const pageOf = (kind: DayMessageKind, rateCode: string, items: Item[]) =>
  kind === "review" ? `/rate/${rateCode}` : kind === "refill" && items.length === 1 && items[0]!.slug ? `/products/${items[0]!.slug}` : "/products";
