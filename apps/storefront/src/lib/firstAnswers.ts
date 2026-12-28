import { journalPath, readJournal } from "@shoppilot/shared";
import { buildCollectionCatalogQuery, buildProductCatalogQuery, listParts, readCatalogParams } from "../components/catalog/query";
import { journalListPath } from "./journal";

/** The id of the script in the page that holds the answers. */
export const firstAnswersId = "first-answers";

/** Tells the page that the app now answers taps (server/draw.tsx). */
export const appReadyEvent = "app-ready";

/** `at` is when they were read. */
export type FirstAnswers = { at: number; answers: Record<string, unknown>; words?: Record<string, string> };

/** The announcement bar a shopper closed for good. */
export const closedBarCookie = "closed-announcement";
export const closedBarValue = (items: Array<{ id: string }>) => items.map((item) => item.id).join(":");

type FirstPage = {
  /** The page's code. */
  file: string;
  asks: string[];
  /** For what can only be asked once those answers are there. */
  then?: (answers: Record<string, unknown>) => string[];
  /** Shows the same to every shopper, so the server can draw it. */
  isSame: boolean;
};

/** Pages about the shopper's own things: only what is around them can be known before. */
const ownPages: Record<string, string> = { account: "account/Page", cart: "cart/Page", checkout: "checkout/Page", contact: "contact/Page", "gift-card": "gift-card/Page", "track-order": "track-order/Page", wishlist: "wishlist/Page" };

/** The other collections, one tap away from the one that is open. */
export const collectionLinksPath = "/api/collections?page=1&limit=20&isActive=true";

/** Only asked for when the home page has the part for them. */
export const homeQuestionsPath = "/api/faqs/active?limit=100";
type HomeParts = { sections?: Array<{ type?: string; settings?: unknown }> } | undefined;
export const hasQuestions = (home: HomeParts) => home?.sections?.some((section) => section.type === "faqs") ?? false;
/** The articles that the home page shows. Empty when it has no part for them. */
export const homeArticlesPath = (home: HomeParts) => {
  const part = home?.sections?.find((section) => section.type === "journal");
  return part ? journalPath(readJournal(part.settings)) : "";
};

const everyPage = ["/api/settings", "/api/navigation/active?location=header", "/api/navigation/active?location=footer", "/api/cms/announcement-bar", "/api/categories?page=1&limit=6&isActive=true"];

/** Null for one that would turn into another address at the API, such as "..". */
const readSlug = (part: string) => {
  try {
    const slug = decodeURIComponent(part);
    return /[/?#\\]|^\.+$/.test(slug) ? null : slug;
  } catch {
    return null;
  }
};

/**
 * What a page asks the API for first. The store's web server (server/main.ts) asks the same while it sends
 * the page and puts the answers inside, so a phone does not wait for another trip to the API and back.
 * These are the addresses the page's own loader uses; a test in the API keeps the two the same.
 */
export const firstPageAt = (path: string, search = ""): FirstPage | null => {
  const [section = "", part, ...rest] = path.split("/").filter(Boolean);
  const slug = part && readSlug(part);
  if (rest.length || slug === null) return null;
  const params = readCatalogParams({ url: `http://store/${search}` });
  const parts = listParts(params.show);
  const lists = (category?: string) => parts.map(({ page, limit }) => `/api/products?${buildProductCatalogQuery(category ? { ...params, category } : params, page, limit)}`);
  const known = (file: string, asks: string[], then?: FirstPage["then"]): FirstPage => ({ file: `src/pages/${file}.tsx`, asks: [...everyPage, ...asks], then, isSame: true });

  if (!section) {
    const sections = "/api/page-sections/active?pageKey=home";
    return known(
      "home/Page",
      [
        "/api/categories?page=1&limit=8",
        "/api/collections?page=1&limit=8&isActive=true",
        "/api/products?page=1&limit=40&isActive=true",
        "/api/products?page=1&limit=40&isActive=true&isFeatured=true",
        sections,
        "/api/cms/public/pages/home/sections/hero",
        "/api/reviews/testimonials?limit=6"
      ],
      (answers) => {
        const home = answers[sections] as HomeParts;
        return [hasQuestions(home) ? homeQuestionsPath : "", homeArticlesPath(home)].filter(Boolean);
      }
    );
  }
  if (section === "products" && slug) return known("products/DetailPage", ["/api/shipping/zones/active", `/api/products/slug/${encodeURIComponent(slug)}`]);
  if (section === "products") return known("products/Page", [...lists(), "/api/categories?page=1&limit=100", "/api/products/filters"]);
  if (section === "collections" && slug) {
    return known("collections/Page", [
      ...parts.map(({ page, limit }) => `/api/collections/slug/${slug}?${buildCollectionCatalogQuery(params, page, limit)}`),
      "/api/categories?page=1&limit=100",
      collectionLinksPath,
      `/api/products/filters?collection=${slug}`
    ]);
  }
  if (section === "categories" && slug) {
    const list = "/api/categories?page=1&limit=100&isActive=true";
    return known("categories/DetailPage", [list], (answers) => {
      const category = (answers[list] as { items?: Array<{ _id: string; slug: string }> } | undefined)?.items?.find((item) => item.slug === slug)?._id;
      return category ? [...lists(category), `/api/products/filters?category=${category}`] : [];
    });
  }
  if (section === "journal") return slug ? known("journal/ArticlePage", [`/api/articles/slug/${encodeURIComponent(slug)}`]) : known("journal/Page", [journalListPath(search)]);
  if (section === "pages" && slug) return known("cms/Page", [`/api/pages/slug/${encodeURIComponent(slug)}`]);
  if (section === "sets" && !slug) return known("sets/Page", ["/api/offers/sets"]);
  if (section === "finder" && !slug) return known("finder/Page", ["/api/finder"]);
  if (section === "delivery" && !slug) return known("delivery/Page", ["/api/shipping/zones/active"]);
  const ownPage = slug ? undefined : ownPages[section];
  return ownPage ? { ...known(ownPage, []), isSame: false } : null;
};

// An old copy of the page, such as one the browser kept, must not bring back old prices.
const maxAgeMs = 2 * 60 * 1000;

const readScript = (): Pick<FirstAnswers, "answers" | "words"> => {
  if (typeof document === "undefined") return { answers: {} };
  try {
    const first = JSON.parse(document.getElementById(firstAnswersId)?.textContent ?? "null") as FirstAnswers;
    return Math.abs(Date.now() - first.at) < maxAgeMs ? first : { answers: {} };
  } catch {
    return { answers: {} };
  }
};

/** The answers that came with this page, or nothing when there are none or they are too old. */
export const readFirstAnswers = () => readScript().answers;

/** The owner's words in those answers, in the shop's second language. */
export const readFirstWords = () => readScript().words;
