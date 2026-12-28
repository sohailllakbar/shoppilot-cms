import { domainToASCII } from "node:url";

/** In "noor.com.pk" the ending has two parts. The store has the same rule (store-slug.ts). */
const twoPartEnding = /\.(com|co|net|org|web|gen|biz|edu|gov|ac)\.[a-z]{2}$/;
const label = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/** "https://www.Noor.pk/shop" is "www.noor.pk". Null when it cannot be the address of a shop. */
export const readAddress = (text: string): string | null => {
  const host = text.trim().replace(/^[a-z]+:\/\//i, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
  // A port, a name with a password or an email address.
  if (!host || /[\s:@]/.test(host)) return null;
  const name = domainToASCII(host.toLowerCase());
  const parts = name.split(".");
  if (name.length > 253 || parts.length < 2 || !parts.every((part) => label.test(part))) return null;
  // The ending of an IP address is a number. These other ones never lead anywhere on the internet.
  if (!/^([a-z]{2,}|xn--[a-z0-9-]+)$/.test(parts.at(-1)!) || /(^|\.)(localhost|local|internal|test|example|invalid|onion|lan|home|arpa)$/.test(name)) return null;
  return twoPartEnding.test(`.${name}`) && parts.length === 2 ? null : name;
};

/** What somebody bought ("noor.pk"), and what they put in front of it ("www", "shop" or nothing). */
export const splitAddress = (name: string) => {
  const parts = name.split(".");
  const bought = twoPartEnding.test(name) ? 3 : 2;
  return { bought: parts.slice(-bought).join("."), front: parts.slice(0, -bought).join(".") };
};

/** "noor.pk" and "www.noor.pk" belong to one shop. Under this name it is written down. */
export const keyOf = (name: string) => name.replace(/^www\./, "");

/** Both ways to type an address: the one the shop is at, and the one that leads to it. */
export const namesOf = (name: string): string[] => {
  const { bought, front } = splitAddress(name);
  return front && front !== "www" ? [name] : [name, front === "www" ? bought : `www.${bought}`];
};

export type AddressLine = { type: "CNAME" | "A" | "TXT"; name: string; value: string };

/**
 * What the owner writes at the company they bought the name from. "www" can point to a name, and that name says which
 * shop it is. The name itself can only point to a number. An empty one means that we could not find out our own.
 */
export const linesFor = (name: string, target: string, numbers: string[]): AddressLine[] => {
  const { front } = splitAddress(name);
  if (front && front !== "www") return [{ type: "CNAME", name: front, value: target }];
  return [{ type: "CNAME", name: "www", value: target }, ...(numbers.length ? numbers : [""]).map((value): AddressLine => ({ type: "A", name: "@", value }))];
};

/** Only asked for when the other lines do not say which shop it is. */
export const proofLine = (name: string, code: string): AddressLine => {
  const { front } = splitAddress(name);
  return { type: "TXT", name: ["_shoppilot", ...(front && front !== "www" ? [front] : [])].join("."), value: `shop-${code}` };
};

/** The short name of a shop in one of our own addresses, for "https://{slug}.example.com". */
export const slugInOurs = (host: string, pattern: string): string | null => {
  const [before, after] = pattern.replace(/^https?:\/\//, "").replace(/[:/].*$/, "").split("{slug}");
  if (before !== "" || !after?.startsWith(".") || !host.endsWith(after)) return null;
  const slug = host.slice(0, -after.length);
  return /^[a-z0-9-]+$/.test(slug) && slug !== "www" ? slug : null;
};

/** Our own name, or one of its shops: nobody can bring that as their own. */
export const isOurs = (host: string, pattern: string) => {
  const own = pattern.replace(/^https?:\/\//, "").replace(/[:/].*$/, "").replace("{slug}.", "");
  return host === own || host.endsWith(`.${own}`);
};
