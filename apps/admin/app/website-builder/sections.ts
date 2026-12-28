import { standardHomeSectionPlace, standardHomeSections, type StandardHomeSection } from "@shoppilot/shared";
import type { PageSection, PageSectionType } from "./types";

const builders = "/website-builder/pages/home/sections";

type SectionKind = { name: string; about: string; editor?: string; /** One of these is enough for a page. */ single?: true };

/** What each part of the home page is called, and where it is edited. */
export const sectionKinds: Record<Exclude<PageSectionType, "hero">, SectionKind> = {
  product_grid: { name: "Product row", about: "New arrivals, sale, or products you choose", editor: `${builders}/product-rows` },
  category_grid: { name: "Shop by category", about: "Photo tiles of your categories", editor: `${builders}/categories`, single: true },
  collection_grid: { name: "Shop by collection", about: "Photo tiles of your collections", editor: `${builders}/collections`, single: true },
  banner: { name: "Promotional banner", about: "A wide picture for a sale or a new season", editor: `${builders}/promotional-banner` },
  reviews: { name: "Customer reviews", about: "What happy customers wrote", editor: `${builders}/testimonials`, single: true },
  newsletter: { name: "Newsletter sign-up", about: "A box where customers leave their email", editor: `${builders}/newsletter`, single: true },
  shop_look: { name: "Shop the look", about: "One photo with several products, and a dot on each of them", editor: `${builders}/shop-the-look` },
  product_tabs: { name: "Product tabs", about: "New, sale and categories in one place", editor: `${builders}/product-tabs` },
  shop_videos: { name: "Watch and shop", about: "Your YouTube, TikTok or Instagram videos, each with its product", editor: `${builders}/watch-and-shop` },
  promise_line: { name: "Line of promises", about: "Short promises that move by, such as free delivery and easy returns", editor: `${builders}/promise-line` },
  need_links: { name: "Shop by need", about: "Small photos or words, such as Dry skin or For a wedding", editor: `${builders}/shop-by-need` },
  before_after: { name: "Before and after", about: "Two photos with a line to pull from one to the other", editor: `${builders}/before-and-after` },
  story: { name: "Your story", about: "A large photo beside your own words", editor: `${builders}/story` },
  content: { name: "Text", about: "Your own words, with or without a photo", editor: `${builders}/text` },
  faqs: { name: "Questions and answers", about: "The first questions of your list. Each opens with a tap", editor: `${builders}/questions`, single: true },
  journal: { name: "From the journal", about: "The newest articles of your journal", editor: `${builders}/journal`, single: true }
};

const productSources: Partial<Record<PageSection["dataSource"], string>> = {
  latest_products: "Newest products",
  featured_products: "Featured products",
  sale_products: "Products on sale",
  category_products: "Products from one category",
  manual: "Products you chose"
};

export type HomeRow = { key: string; type: Exclude<PageSectionType, "hero">; title: string; about: string; section?: PageSection; isDouble?: boolean };

type Counts = { categoriesWithPhoto: number; products: number; reviews: number };

/** The rows of the home page in the store's own order: what the owner saved, and what the store adds by itself. */
export const homeRows = (sections: PageSection[], counts: Counts): HomeRow[] => {
  const seen = new Set<string>();
  const saved = sections
    .filter((section) => section.type !== "hero")
    .map((section) => {
      const type = section.type as HomeRow["type"];
      const about = type === "product_grid" ? (productSources[section.dataSource] ?? sectionKinds[type].about) : sectionKinds[type].about;
      // Twice the same newest products under the same title is nearly always a mistake.
      const twin = [type, section.title.trim().toLowerCase(), section.dataSource].join("|");
      const isDouble = section.isActive && type === "product_grid" && section.dataSource !== "manual" && section.dataSource !== "category_products" && seen.has(twin);
      if (section.isActive) seen.add(twin);
      return { place: section.sortOrder, row: { key: section._id, type, title: section.title, about, section, isDouble } };
    });
  const automatic = standardHomeSections({ savedTypes: sections.map((section) => section.type), ...counts }).map((type: StandardHomeSection) => ({
    place: standardHomeSectionPlace[type],
    row: { key: type, type, title: type === "product_grid" ? "New Arrivals" : "", about: sectionKinds[type].about }
  }));
  return [...saved, ...automatic].sort((left, right) => left.place - right.place).map(({ row }) => row);
};

/** The ids of the saved sections after moving one of them a step up or down. */
export const moved = (sections: PageSection[], id: string, step: -1 | 1): PageSection[] => {
  const from = sections.findIndex((section) => section._id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= sections.length) return sections;
  const next = [...sections];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next.map((section, index) => ({ ...section, sortOrder: (index + 1) * 10 }));
};
