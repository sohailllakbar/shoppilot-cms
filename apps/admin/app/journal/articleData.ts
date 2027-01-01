import { newAddress } from "../collections/collectionData";
import type { PickedProduct } from "../components/ProductPicker";
import { writeDate, here } from "../lib/local";
import { toStoreDay } from "../lib/storeDay";
import type { Article, ArticleCard } from "./types";

export type ArticleForm = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  photo: string;
  topic: string;
  author: string;
  products: PickedProduct[];
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  isShown: boolean;
  /** Empty until the owner chooses one: then it comes out at the moment it is saved. */
  day: string;
};

export const mostProducts = 12;

export const formFromArticle = (article?: Article, timeZone?: string): ArticleForm => ({
  title: article?.title ?? "",
  slug: article?.slug ?? "",
  excerpt: article?.excerpt ?? "",
  content: article?.content ?? "",
  photo: article?.photo ?? "",
  topic: article?.topic ?? "",
  author: article?.author ?? "",
  products: article?.products ?? [],
  metaTitle: article?.metaTitle ?? "",
  metaDescription: article?.metaDescription ?? "",
  ogImage: article?.ogImage ?? "",
  isShown: article ? article.status === "published" : true,
  day: toStoreDay(article?.publishedAt, timeZone)
});

export const findProblem = ({ title, content }: ArticleForm) => (!title.trim() ? "Give the article a title." : !content.trim() ? "The article has no text yet." : "");

/** `savedDay` is the day it had before. The same day again would move an article of today to midnight. */
export const articlePayload = ({ isShown, day, products, ...form }: ArticleForm, savedDay = "") => ({
  title: form.title.trim(),
  slug: newAddress(form.slug || form.title, "article"),
  excerpt: form.excerpt.trim(),
  content: form.content.trim(),
  photo: form.photo,
  topic: form.topic.trim(),
  author: form.author.trim(),
  products: products.map(({ _id }) => _id),
  metaTitle: form.metaTitle.trim(),
  metaDescription: form.metaDescription.trim(),
  ogImage: form.ogImage,
  status: isShown ? "published" : "draft",
  ...(day === savedDay ? {} : { publishedAt: day || null })
});

const readDay = (value: string, timeZone?: string) => writeDate(new Date(`${toStoreDay(value, timeZone)}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Whether shoppers see it, in words. */
export const articleState = ({ status, publishedAt }: Pick<ArticleCard, "status" | "publishedAt">, timeZone?: string, now = Date.now()): { text: string; isWaiting: boolean } => {
  if (status !== "published" || !publishedAt) return { text: "Hidden", isWaiting: false };
  const isWaiting = new Date(publishedAt).getTime() > now;
  return { text: `${isWaiting ? "Comes out on" : "Out since"} ${readDay(publishedAt, timeZone)}`, isWaiting };
};

/** What people search for before they buy. What is in brackets is for the owner to fill in. */
export const starters: Array<{ name: string; title: string; topic: string; excerpt: string; content: string }> = [
  {
    name: "How to care for something",
    title: "How to care for your [product]",
    topic: "Care",
    excerpt: "A few simple habits, and it stays beautiful for years.",
    content: "[One or two sentences: what it is made of, and why care pays off.]\n\n## Every day\n\n- [For example: keep it dry.]\n- [For example: put it back in its box.]\n\n## How to clean it\n\n1. [First step.]\n2. [Second step.]\n3. [Third step.]\n\n> [The one thing people get wrong.]\n\n[Close with where to ask, or which product helps.]"
  },
  {
    name: "Gift ideas",
    get title() { return `[Five] gifts for [${here().feast}]`; },
    topic: "Gifts",
    excerpt: "For every person and every purse.",
    content: "[Who are these gifts for, and until which day do you deliver in time?]\n\n## [First gift]\n\n[Two sentences: who will love it, and why. Put a link to the product here.]\n\n## [Second gift]\n\n[Two sentences.]\n\n## [Third gift]\n\n[Two sentences.]\n\n## How we pack it\n\n[Do you wrap gifts, or write a card? Say it here.]"
  },
  {
    name: "Help to choose",
    title: "How to choose the right [product]",
    topic: "Guides",
    excerpt: "Three questions, and you know which one is yours.",
    content: "[The question customers ask you most often, in their own words.]\n\n## What do you need it for?\n\n[Every day, or for one big day? Say which of your products fits which.]\n\n## Which size?\n\n[How to measure, in one or two sentences.]\n\n## What does it cost?\n\n[What a shopper gets for a little more money.]\n\nStill not sure? Write to us, and we help you."
  }
];
