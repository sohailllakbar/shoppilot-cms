import type { KitLink } from "./heroes.js";
import type { KitSection } from "./types.js";

/** The free photos of a kit come from Unsplash (unsplash.com/license). They are loaded from there and not kept here. */
export const photo = (id: string) => `https://images.unsplash.com/photo-${id}`;

/** A close-up of the same photo, as the second one: where to look, in parts of its width and height, and how near. */
export const closeUp = (id: string, x: number, y: number, zoom = 2, shape = "3:4") => `${photo(id)}?fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${zoom}&ar=${shape}`;

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const toCategory = (name: string): KitLink => ({ type: "category", value: slugify(name), label: name });
export const toCollection = (name: string, slug = slugify(name)): KitLink => ({ type: "collection", value: slug, label: name });
export const toPage = (title: string): KitLink => ({ type: "page", value: slugify(title), label: title });
export const toEverything: KitLink = { type: "page", value: "/products", label: "All products" };

type Icon = "none" | "truck" | "returns" | "cash" | "shield" | "gift" | "leaf" | "heart" | "star" | "chat";
type Tone = "light" | "soft" | "dark";
const columns = { desktopColumns: "4", mobileColumns: "2" };
/** "small" means: the corners of the look. */
const tiles = { ...columns, borderRadius: "small" };

/** The parts of a home page. A part without content, such as reviews in a new shop, does not show. */
export const promises = (tone: Tone, ...items: Array<[text: string, icon: Icon]>): KitSection => ({ type: "promise_line", settings: { items: items.map(([text, icon]) => ({ text, icon })), tone, speed: "normal" } });
export const categories = (title: string): KitSection => ({ type: "category_grid", title, dataSource: "categories", settings: tiles });
export const collections = (title: string): KitSection => ({ type: "collection_grid", title, dataSource: "collections", settings: tiles });
export const newest = (title: string, subtitle = ""): KitSection => ({ type: "product_grid", title, subtitle, dataSource: "latest_products", buttonText: "See everything", buttonLink: "/products", settings: columns });
export const favourites = (title: string, subtitle = ""): KitSection => ({ type: "product_grid", title, subtitle, dataSource: "featured_products", buttonText: "See everything", buttonLink: "/products", settings: columns });
/** Shows as soon as something is on sale. */
export const onSale = (title: string): KitSection => ({ type: "product_grid", title, dataSource: "sale_products", settings: columns });
export const needs = (title: string, shape: "round" | "tall" | "words", ...items: Array<[label: string, link: KitLink, image?: string]>): KitSection => ({ type: "need_links", title, settings: { shape, items: items.map(([label, link, image = ""]) => ({ label, image, link })) } });
export const shopTheLook = (title: string, subtitle: string, image: string, ratio: number, points: Array<{ product: string; x: number; y: number }>): KitSection => ({ type: "shop_look", title, subtitle, image, linkedProducts: points.map(({ product }) => product), settings: { ratio, points } });
export const story = (words: { title: string; subtitle: string; text: string; image: string; button: string; link: KitLink; side?: "left" | "right"; tone?: Tone }): KitSection => ({
  type: "story",
  title: words.title,
  subtitle: words.subtitle,
  description: words.text,
  image: words.image,
  buttonText: words.button,
  settings: { side: words.side ?? "right", tone: words.tone ?? "soft", link: words.link }
});
export const reviews = (title: string): KitSection => ({ type: "reviews", title, dataSource: "reviews", settings: {} });
export const questions = (title: string): KitSection => ({ type: "faqs", title, dataSource: "faqs", settings: {} });
export const newsletter = (title: string, description: string): KitSection => ({ type: "newsletter", title, description, settings: {} });
