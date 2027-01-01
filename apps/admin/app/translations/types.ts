import { say } from "@shoppilot/shared";
import type { ShopLanguage } from "@shoppilot/shared";

export type TextKind = "home" | "menu" | "products" | "groups" | "pages" | "questions" | "offers" | "shop";
export type Summary = { first: ShopLanguage; language: ShopLanguage | null; isAiReady: boolean; /** Of all of them, each text once. */ total: number; done: number; kinds: Array<{ kind: TextKind; total: number; done: number }> };
export type ShopText = { key: string; where: string; field: string; source: string; text: string; by: "hand" | "file" | "ai" | null };
export type TextList = { language: ShopLanguage; items: ShopText[]; pagination: { page: number; limit: number; total: number; totalPages: number } };

export const kindNames: Record<TextKind, string> = {
  home: "Home page",
  menu: "Menus",
  products: "Products",
  groups: "Categories and collections",
  pages: "Pages and articles",
  questions: "Questions",
  offers: "Offers",
  shop: "Your shop"
};

const fieldNames: Record<string, string> = {
  name: "Name",
  shortDescription: "Short description",
  content: "Text",
  text: "Text",
  excerpt: "Short text",
  metaTitle: "Title in Google",
  metaDescription: "Text in Google",
  sizes: "Size",
  get colors() { return say("Colour"); },
  tags: "Tag",
  value: "Detail",
  label: "Name",
  hint: "Hint",
  columns: "Size chart",
  note: "Note",
  alt: "What a photo shows",
  altText: "What a photo shows",
  imageAlt: "What a photo shows",
  eyebrow: "Small line above the title",
  eyebrowText: "Small line above the title",
  cities: "City",
  estimatedDeliveryDays: "How long it takes"
};

/** "promoButtonText" is "Promo button text": a field that has no name of its own here is still readable. */
export const fieldName = (field: string) => {
  if (fieldNames[field]) return fieldNames[field];
  const words = field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
