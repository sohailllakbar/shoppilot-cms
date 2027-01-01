import { say } from "@shoppilot/shared";
import { newAddress } from "../collections/collectionData";
import { paysAtTheDoorHere } from "../lib/local";
import type { CmsPage } from "./types";

export type PageForm = { title: string; slug: string; excerpt: string; content: string; featuredImage: string; metaTitle: string; metaDescription: string; ogImage: string; isShown: boolean };

export const formFromPage = (page?: CmsPage): PageForm => ({
  title: page?.title ?? "",
  slug: page?.slug ?? "",
  excerpt: page?.excerpt ?? "",
  content: page?.content ?? "",
  featuredImage: page?.featuredImage ?? "",
  metaTitle: page?.metaTitle ?? "",
  metaDescription: page?.metaDescription ?? "",
  ogImage: page?.ogImage ?? "",
  isShown: page ? page.status === "published" : true
});

export const findProblem = ({ title, content }: PageForm) => (!title.trim() ? "Give the page a title." : !content.trim() ? "The page has no text yet." : "");

export const pagePayload = ({ isShown, ...form }: PageForm) => ({
  ...form,
  title: form.title.trim(),
  slug: newAddress(form.slug || form.title, "page"),
  excerpt: form.excerpt.trim(),
  content: form.content.trim(),
  metaTitle: form.metaTitle.trim(),
  metaDescription: form.metaDescription.trim(),
  status: isShown ? "published" : "draft"
});

/** Pages that most shops have. The words are a start: what is in brackets is for the owner to fill in. */
export const starters: Array<{ title: string; content: string }> = [
  { title: "About us", content: "We are [your name], and we sell [what you sell] in [your city].\n\n## How it began\n\n[Two or three sentences: when you started, and why.]\n\n## What you can count on\n\n- [For example: we look at every piece before we send it.]\n- [For example: we answer the same day.]" },
  { title: "Delivery and returns", content: "## Delivery\n\n- We send your order within [1 to 2] days.\n- It arrives within [3 to 5] days.\n- Delivery costs [amount]. From [amount] it is free.\n\n## Sending something back\n\n1. Write to us within [7] days after it arrived.\n2. We tell you where to send it.\n3. You get your money back within [5] days after it is here.\n\nPlease send it back unused, with its label." },
  { title: "Privacy", get content() { return say("We ask only for what we need to bring you your order.\n\n## What we keep\n\n- Your name, phone number and address, for the delivery.\n- Your email address, for messages about your order.\n- What you ordered, for returns and for our accounts.\n\n## Who sees it\n\nOnly we, and the courier who brings your order. We never sell it.\n\n## Your choice\n\nWrite to [your email], and we show you what we have about you, or delete it."); } },
  { title: "Terms and conditions", get content() { return "These rules are for every order in this shop.\n\n## Your order\n\nYour order is agreed when we confirm it. If something is sold out, we tell you and you pay nothing for it.\n\n## Prices and paying\n\nAll prices are in [your currency]. You can pay [" + (paysAtTheDoorHere() ? "cash on delivery, by bank transfer" : "by bank transfer") + "].\n\n## Questions\n\nWrite to [your email] or call [your phone]."; } }
];

/** Words in brackets that were never filled in: shoppers would read them. */
export const unfinished = (content: string) => content.match(/\[[^\]\n]{3,}\](?!\()/g) ?? [];
