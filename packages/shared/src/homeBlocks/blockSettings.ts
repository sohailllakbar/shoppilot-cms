import { emptyLink } from "../heroCore/links";
import type { HeroLink } from "../heroCore/types";

/**
 * The settings of some blocks of the home page, read with care: whatever was saved, the store and the
 * admin's form get something they can draw.
 */
const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const list = (value: unknown, most: number) => (Array.isArray(value) ? value.slice(0, most).map(record) : []);
const text = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback);
const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => (allowed.includes(value as T) ? (value as T) : fallback);
const photo = (value: unknown) => (/^https?:\/\//i.test(text(value)) ? text(value) : "");

const readLink = (value: unknown): HeroLink => {
  const link = record(value);
  if (typeof link.type !== "string") return emptyLink();
  return { type: link.type as HeroLink["type"], value: text(link.value), label: text(link.label) };
};

/** Small line drawings for a promise, on a square of 24. */
export const promiseIcons = {
  truck: { name: "Delivery van", path: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" },
  returns: { name: "Return arrow", path: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" },
  cash: { name: "Money", path: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9.5v.01M18 14.5v.01" },
  shield: { name: "Shield", path: "M12 3l7.5 3v5.5c0 4.5-3 7.7-7.5 9.5-4.5-1.8-7.5-5-7.5-9.5V6zM9 12l2 2 4-4.5" },
  gift: { name: "Gift", path: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S10.5 3 8 3a2 2 0 0 0 0 4zM12 7s1.5-4 4-4a2 2 0 0 1 0 4z" },
  leaf: { name: "Leaf", path: "M5 19c0-9 5-14 15-14 0 10-5 15-13 14M5 21c1-5 4-8 9-10" },
  heart: { name: "Heart", path: "M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.3 12 20 12 20z" },
  star: { name: "Star", path: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" },
  chat: { name: "Speech bubble", path: "M4 5h16v11H10l-4 4v-4H4z" }
} as const;

export type PromiseIcon = keyof typeof promiseIcons | "none";
export type BlockTone = "light" | "soft" | "dark";

const tones = ["light", "soft", "dark"] as const;

export type PromiseLineSettings = { items: { text: string; icon: PromiseIcon }[]; tone: BlockTone; speed: "slow" | "normal" | "fast" };
export const mostPromises = 8;

export const readPromiseLine = (settings: unknown): PromiseLineSettings => {
  const { items, tone, speed } = record(settings);
  return {
    items: list(items, mostPromises).map((item) => ({ text: text(item.text), icon: item.icon === "none" || text(item.icon) in promiseIcons ? (item.icon as PromiseIcon) : "none" })),
    tone: oneOf(tone, tones, "soft"),
    speed: oneOf(speed, ["slow", "normal", "fast"] as const, "normal")
  };
};

export type NeedLinksSettings = { items: { label: string; image: string; link: HeroLink }[]; shape: "round" | "tall" | "words" };
export const mostNeeds = 12;

export const readNeedLinks = (settings: unknown): NeedLinksSettings => {
  const { items, shape } = record(settings);
  return {
    items: list(items, mostNeeds).map((item) => ({ label: text(item.label), image: photo(item.image), link: readLink(item.link) })),
    shape: oneOf(shape, ["round", "tall", "words"] as const, "round")
  };
};

export type BeforeAfterSettings = { before: string; after: string; beforeLabel: string; afterLabel: string; note: string; ratio: number };

export const readBeforeAfter = (settings: unknown): BeforeAfterSettings => {
  const { before, after, beforeLabel, afterLabel, note, ratio } = record(settings);
  return {
    before: photo(before),
    after: photo(after),
    beforeLabel: text(beforeLabel, "Before"),
    afterLabel: text(afterLabel, "After"),
    note: text(note),
    ratio: typeof ratio === "number" && Number.isFinite(ratio) ? Math.min(2.4, Math.max(0.5, ratio)) : 0.8
  };
};

export type StorySettings = { side: "left" | "right"; tone: BlockTone; link: HeroLink; facts: { big: string; small: string }[] };
export const mostFacts = 3;

export const readStory = (settings: unknown): StorySettings => {
  const { side, tone, link, facts } = record(settings);
  return {
    side: oneOf(side, ["left", "right"] as const, "left"),
    tone: oneOf(tone, tones, "soft"),
    link: readLink(link),
    facts: list(facts, mostFacts).map((fact) => ({ big: text(fact.big), small: text(fact.small) }))
  };
};

export type TextBlockSettings = { align: "left" | "center"; tone: BlockTone };

export const readTextBlock = (settings: unknown): TextBlockSettings => {
  const { align, tone } = record(settings);
  return { align: oneOf(align, ["center", "left"] as const, "center"), tone: oneOf(tone, tones, "light") };
};

export type QuestionsSettings = { most: number; topic: string };
export const mostQuestions = 12;

export const readQuestions = (settings: unknown): QuestionsSettings => {
  const { most, topic } = record(settings);
  return { most: typeof most === "number" && Number.isFinite(most) ? Math.min(mostQuestions, Math.max(2, Math.round(most))) : 6, topic: text(topic) };
};

/** The questions this block shows, and whether the shop has more of them. */
export const questionsOf = <Faq extends { category?: string }>(faqs: Faq[], { most, topic }: QuestionsSettings) => {
  const shown = faqs.filter((faq) => !topic || faq.category === topic).slice(0, most);
  return { shown, hasMore: faqs.length > shown.length };
};

export type JournalSettings = { most: number; topic: string };
export const mostArticles = 6;

export const readJournal = (settings: unknown): JournalSettings => {
  const { most, topic } = record(settings);
  return { most: typeof most === "number" && Number.isFinite(most) ? Math.min(mostArticles, Math.max(2, Math.round(most))) : 3, topic: text(topic) };
};

/** What the home page asks the API for, when it has the part for articles. */
export const journalPath = ({ most, topic }: JournalSettings) => `/api/articles?limit=${most}${topic ? `&topic=${encodeURIComponent(topic)}` : ""}`;
