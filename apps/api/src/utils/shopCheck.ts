import { resolveLinkHref } from "../validations/heroCore.validation.js";
import { isShown } from "./offers.js";

/**
 * Words that somebody forgot to replace. Only what no shop would ever write to its customers: "test" alone
 * is not here (a cream has a patch test), and neither is "add your text" (a ring has an engraving).
 */
const forgotten = [
  String.raw`lorem ipsum|dolor sit amet|\basdf`,
  String.raw`\bhigh[- ]converting\b`,
  String.raw`\b(?:hero|banner|testimonials?|newsletter|faq) section\b`,
  String.raw`\b(?:dummy|placeholder|sample|example) (?:text|content|description|title|page|question|answer|review)\b`,
  String.raw`\byour (?:heading|headline|title|subtitle|text|content|description) (?:goes )?here\b`,
  String.raw`^\s*(?:<[^>]+>\s*)*(?:qa|test|dummy|untitled|updated) (?:product|category|collection|page|banner|review|question|faq)\b`,
  String.raw`\bsafe to delete\b`
].map((pattern) => `(?:${pattern})`);
export const templateWords = new RegExp(forgotten.join("|"), "i");

const plain = (text: string) => text.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();

/** The sentence with the forgotten words in it, short enough for a list. Empty when there are none. */
export const forgottenSentence = (text: string | null | undefined): string => {
  if (!text || !templateWords.test(text)) return "";
  const sentences = plain(text).match(/[^.!?]+[.!?]*/g) ?? [];
  const sentence = (sentences.find((each) => templateWords.test(each)) ?? plain(text)).trim();
  return sentence.length > 90 ? `${sentence.slice(0, 90).replace(/\s+\S*$/, "")}…` : sentence;
};

/** Names that only the owner sees. */
const forTheOwner = new Set(["sectionName", "sectionKey", "pageKey"]);

/** The same, anywhere in what a part of a page shows. */
export const findForgotten = (content: unknown): string => {
  if (typeof content === "string") return /^(?:https?:\/)?\//.test(content) ? "" : forgottenSentence(content);
  if (!content || typeof content !== "object") return "";
  for (const [key, value] of Object.entries(content).filter(isShown)) {
    const found = forTheOwner.has(key) ? "" : findForgotten(value);
    if (found) return found;
  }
  return "";
};

type Row = { type: string; title?: string | null; dataSource?: string | null; [field: string]: unknown };

/** What stands more than once on a page and shows the same each time. */
export const findDoubleRow = (rows: Row[]): { title: string; times: number } | null => {
  const times = new Map<string, { title: string; times: number }>();
  for (const { type, title, dataSource, linkedCategory, linkedProducts, ...rest } of rows) {
    const { subtitle, description, image, buttonLink, settings } = rest;
    // The same products are the same row, also when one shows four and the other five beside each other.
    const what = type === "product_grid" ? [linkedCategory ?? null, linkedProducts ?? []] : [subtitle || "", description || "", image || "", buttonLink || "", settings ?? {}, linkedProducts ?? []];
    const key = JSON.stringify([type, (title ?? "").trim().toLowerCase(), dataSource, what]);
    const seen = times.get(key);
    if (seen) seen.times += 1;
    else times.set(key, { title: (title ?? "").trim(), times: 1 });
  }
  return [...times.values()].filter((row) => row.times > 1).sort((a, b) => b.times - a.times)[0] ?? null;
};

export type ShopLink = { name: string; path: string };

const linkTypes = new Set(["page", "product", "collection", "category", "custom"]);
const firstText = (...values: unknown[]) => values.map((value) => (typeof value === "string" ? value.trim() : "")).find(Boolean) ?? "";
/** An address inside the shop, without what stands behind it. Null for other websites. */
const inside = (address: string | null) => (address && /^\/(?!\/)/.test(address) ? address.replace(/[?#].*$/, "").replace(/\/+$/, "") || "/" : null);

/** A button that is switched off for every screen leads nobody anywhere. */
const withoutHiddenButtons = (part: Record<string, unknown>): Record<string, unknown> => {
  if (part.showPrimaryButton === false || part.showSecondaryButton === false) {
    return { ...part, ...(part.showPrimaryButton === false ? { primaryButtonLink: null } : {}), ...(part.showSecondaryButton === false ? { secondaryButtonLink: null } : {}) };
  }
  const { buttons, responsive } = part as { buttons?: Record<string, unknown>; responsive?: Record<string, Record<string, unknown> | undefined> };
  if (!buttons || !responsive?.base) return part;
  const isOn = (flag: string) => Object.values(responsive).some((screen) => screen?.[flag] === true);
  return { ...part, buttons: { ...buttons, ...(isOn("showPrimaryButton") ? {} : { primary: null }), ...(isOn("showSecondaryButton") ? {} : { secondary: null }) } };
};

/** Every link inside the shop that a part of a page shows, with the words a shopper sees on it. */
export const collectLinks = (content: unknown, name = ""): ShopLink[] => {
  if (Array.isArray(content)) return content.flatMap((part) => (isShown(["", part]) ? collectLinks(part, name) : []));
  if (!content || typeof content !== "object") return [];
  const part = withoutHiddenButtons(content as Record<string, unknown>);

  if (typeof part.type === "string" && linkTypes.has(part.type) && typeof part.value === "string") {
    const path = inside(resolveLinkHref(part.type, part.value));
    return path ? [{ name: name || firstText(part.label), path }] : [];
  }
  const own = firstText(part.label, part.text, part.buttonText, part.title, part.name) || name;
  return Object.entries(part).filter(isShown).flatMap(([key, value]) => {
    if (typeof value !== "string") return collectLinks(value, own);
    if (!/(?:link|href)$/i.test(key)) return [];
    const path = inside(value.trim());
    if (!path) return [];
    // A button without words is not shown.
    const wordsKey = key.replace(/Link$/, "Text");
    const words = wordsKey !== key && wordsKey in part ? firstText(part[wordsKey]) : own;
    return words ? [{ name: words, path }] : [];
  });
};

/** The links in the text of a page or an article: <a href="/sale">Sale</a> or [Sale](/sale). A photo has a "!" in front. */
export const linksInText = (text: string | null | undefined): ShopLink[] =>
  [
    ...(text ?? "").matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi),
    ...[...(text ?? "").matchAll(/(?<!!)\[([^\]\n]+)\]\(([^()\s]+)\)/g)].map(([all, words, href]) => [all, href, words])
  ].flatMap(([, href = "", words = ""]) => {
    const path = inside(href.trim());
    return path ? [{ name: plain(words), path }] : [];
  });
