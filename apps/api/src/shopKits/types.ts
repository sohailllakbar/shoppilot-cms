import type { StoreLookId, StoreTypeId } from "../models/settings.model.js";
import type { CreatePageSectionInput } from "../validations/pageSection.validation.js";
import type { HeroConfigInput } from "../validations/heroTextOverImage.validation.js";
import type { KitWords } from "./words.js";
import type { SplitConfigInput } from "../validations/heroSplit.validation.js";

/** An answer to one of the questions this kind of shop asks about a product (packages/shared/src/storeTypes.ts). */
export type KitAnswer = string | string[] | true;

export type KitProduct = {
  name: string;
  /** The key of a category of the kit. */
  category: string;
  /** In Pakistani rupees. */
  price: number;
  short: string;
  text: string;
  images: string[];
  tags: string[];
  sizes?: string[];
  /** With its own photo, the product shows that one when a shopper touches the colour. */
  colors?: Array<[name: string, hex: string, photo?: string]>;
  answers?: Record<string, KitAnswer>;
  /** Names of other products of the kit. */
  goesWith?: string[];
  photoStory?: Array<{ image: string; title: string; text: string }>;
  personalText?: { label: string; hint: string; maxLength: number; isRequired: boolean };
  featured?: true;
  label?: string;
  /** Pieces of each size. */
  stock?: number;
};

export type KitCategory = {
  key: string;
  name: string;
  description: string;
  image: string;
  sizeChart?: { unit: "" | "cm" | "in"; note: string; columns: string[]; rows: string[][] };
};

export type KitCollection = { name: string; slug: string; description: string; image: string; products: string[] };
export type KitPage = { title: string; slug: string; excerpt: string; content: string };
export type KitSection = Pick<CreatePageSectionInput, "type"> & Partial<Omit<CreatePageSectionInput, "type" | "pageKey" | "sortOrder">>;
export type KitHero = { style: "text_over_image"; config: HeroConfigInput } | { style: "split"; config: SplitConfigInput };
type FaqCategory = "orders" | "shipping" | "returns" | "products" | "payments";

/**
 * Everything a new shop of one trade starts with. The texts must be true for every shop of this trade: no
 * delivery days, no guarantees, no "14k gold". What only a demo may say stands under `demo`.
 */
export type ShopKit = {
  type: StoreTypeId;
  look: StoreLookId;
  colours: { primary: string; secondary: string };
  tagline: string;
  description: string;
  /** What Google shows below the name. */
  metaDescription: string;
  categories: KitCategory[];
  products: KitProduct[];
  collections: KitCollection[];
  hero: (look: { corner: number; primary: string; secondary: string }) => KitHero;
  /** Products stand here by name. */
  home: KitSection[];
  /** The first one is "About us". */
  pages: KitPage[];
  faqs: Array<[question: string, answer: string, category: FaqCategory]>;
  /** What a size, a colour and the questions are called, where a country has other words than shopKits/words.ts. */
  words?: KitWords;
  demo: {
    name: string;
    sale: { name: string; percent: number; collection: KitCollection };
    reviews: Array<[product: string, rating: number, title: string, comment: string]>;
    newReview: [product: string, rating: number, title: string, comment: string];
    messages: Array<[subject: string, message: string]>;
    faqs: ShopKit["faqs"];
    /** Answers that only a demo may give for all products, such as a warranty. */
    answers?: Record<string, KitAnswer>;
    /** Sold out, with two people waiting for it. */
    soldOut: string;
  };
};
