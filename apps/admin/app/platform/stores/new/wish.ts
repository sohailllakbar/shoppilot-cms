import type { Store, StorePlan } from "../../types";

export type Kit = { type: string; look: string; primaryColor: string; secondaryColor: string; photo: string; products: Array<{ name: string; image: string }>; productCount: number };
export type Kits = { kits: Kit[]; countries: Array<{ country: string; currency: string }> };

export type Wish = {
  type: string;
  look: string;
  primaryColor: string;
  secondaryColor: string;
  name: string;
  slug: string;
  country: string;
  phone: string;
  email: string;
  ownerName: string;
  ownerEmail: string;
  plan: StorePlan;
  isOpenAtOnce: boolean;
};
export type Opened = { store: Store; owner: { email: string; password: string; emailed: boolean } };

export const emptyWish: Wish = { type: "", look: "", primaryColor: "", secondaryColor: "", name: "", slug: "", country: "Pakistan", phone: "", email: "", ownerName: "", ownerEmail: "", plan: "free", isOpenAtOnce: true };

/** "Amber & House" becomes "amber-house". While somebody types, a "-" at the end may stay. */
export const toAddress = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40);
export const addressOf = (text: string) => toAddress(text).replace(/-+$/, "");

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());

export type Field = "name" | "slug" | "email" | "ownerName" | "ownerEmail";
export type Problems = Partial<Record<Field, string>>;

/** What is missing before the shop can open, in the order of the form. */
export const problemsOf = (wish: Wish): Problems => ({
  ...(wish.name.trim().length < 2 ? { name: "Please write the name of the shop." } : {}),
  ...(addressOf(wish.slug).length < 2 ? { slug: "Please write at least two letters or numbers." } : {}),
  ...(wish.email.trim() && !isEmail(wish.email) ? { email: "This email address is not complete." } : {}),
  ...(wish.ownerName.trim().length < 2 ? { ownerName: "Please write the name of the owner." } : {}),
  ...(isEmail(wish.ownerEmail) ? {} : { ownerEmail: "Please write the email of the owner. They sign in with it." })
});

const fieldOfApi: Record<string, Field> = { "body.name": "name", "body.slug": "slug", "body.email": "email", "body.owner.name": "ownerName", "body.owner.email": "ownerEmail" };
/** The answer of the API, put next to the right question. */
export const problemsFrom = (errors: Array<{ field: string; message: string }> = []): Problems =>
  Object.fromEntries(errors.flatMap(({ field, message }) => (fieldOfApi[field.replace(/^(?!body\.)/, "body.")] ? [[fieldOfApi[field.replace(/^(?!body\.)/, "body.")]!, message]] : [])));

export const bodyOf = ({ ownerName, ownerEmail, isOpenAtOnce, slug, ...wish }: Wish) => ({
  ...wish,
  name: wish.name.trim(),
  slug: addressOf(slug),
  phone: wish.phone.trim(),
  email: wish.email.trim(),
  activateImmediately: isOpenAtOnce,
  owner: { name: ownerName.trim(), email: ownerEmail.trim() }
});
