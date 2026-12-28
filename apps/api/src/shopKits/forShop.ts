import type { CreatePageSectionInput } from "../validations/pageSection.validation.js";
import { slugify } from "./parts.js";
import type { menuLinks } from "./records.js";
import { heroOf, homeSections } from "./records.js";
import type { KitHero, KitPage, ShopKit } from "./types.js";

/** What a shop has already. Its products, categories and collections stay as they are. */
export type OwnShop = {
  categories: Array<{ name: string; slug: string }>;
  collections: string[];
  /** A page that is not published keeps its address, but nothing may lead to it. */
  pages: Array<{ title: string; slug: string; isHidden?: boolean }>;
  hasQuestions: boolean;
  hasSale: boolean;
};

type Link = { type: string; value: string; label: string };
type Section = ReturnType<typeof homeSections>[number];
export type Design = {
  hero: KitHero;
  sections: Array<Partial<CreatePageSectionInput> & Pick<CreatePageSectionInput, "type" | "pageKey"> & { sortOrder: number }>;
  menu: ReturnType<typeof menuLinks>;
  /** Only those that the shop does not have under the same address. */
  pages: KitPage[];
  faqs: ShopKit["faqs"];
};

const mostInMenu = 6;
const everything: Link = { type: "page", value: "/products", label: "All products" };

type HeroWords = { content: { heading: string; description: string }; buttons: Record<"primary" | "secondary", { label: string; link: Link }>; responsive: { base: { showSecondaryButton: boolean } } };
/** Where a hero keeps its words and buttons: beside the photo they are a panel of their own. */
export const wordsOf = (hero: KitHero) => (hero.style === "split" ? hero.config.panels.find(({ kind }) => kind === "words") : hero.config) as unknown as HeroWords;

/** The parts of a kit that speak about its own sample products mean nothing in another shop. */
const onlyForSamples = new Set<Section["type"]>(["shop_look", "before_after", "shop_videos"]);

/**
 * The design of a kit for a shop with its own products: every link leads to something that this shop has,
 * and a part that would show nothing is left out.
 */
export const designFor = (kit: ShopKit, shop: OwnShop): Design => {
  const [categories, collections] = [new Set(shop.categories.map(({ slug }) => slug)), new Set(shop.collections)];
  const pages = kit.pages.filter(({ slug }) => !shop.pages.some((own) => own.slug === slug));
  const shownPages = [...pages, ...shop.pages.filter(({ isHidden }) => !isHidden)];
  const allPages = new Set(shownPages.map(({ slug }) => slug));
  const leads = ({ type, value }: Link) =>
    type === "category" ? categories.has(value) : type === "collection" ? collections.has(value) : type !== "page" || value.startsWith("/") || allPages.has(value);

  const hero = structuredClone(heroOf(kit));
  const { buttons, responsive } = wordsOf(hero);
  if (!leads(buttons.primary.link)) Object.assign(buttons.primary, { label: "Shop now", link: everything });
  if (!leads(buttons.secondary.link)) {
    Object.assign(buttons.secondary, { label: "See everything", link: everything });
    responsive.base.showSecondaryButton = false;
  }

  const { title, slug } = kit.pages[0]!;
  const about: Link = { type: "page", value: slug, label: title };
  const elsewhere = leads(about) ? about : everything;
  const sections = homeSections({ ...kit, home: kit.home.filter(({ type }) => !onlyForSamples.has(type)) }, String).flatMap((section): Section[] => {
    const settings = (section.settings ?? {}) as { items?: Array<{ label: string; image: string; link: Link }>; link?: Link };
    if (section.type === "need_links") {
      const items = (settings.items ?? []).filter(({ link }) => leads(link));
      return items.length > 2 ? [{ ...section, settings: { ...settings, items } }] : [];
    }
    if (section.type === "story" && settings.link && !leads(settings.link)) return [{ ...section, buttonText: elsewhere.label, settings: { ...settings, link: elsewhere } }];
    return [section];
  });

  const menu = [
    { location: "header" as const, label: "New in", linkType: "custom" as const, linkValue: "/products?sort=newest" },
    ...shop.categories.slice(0, mostInMenu).map(({ name, slug }) => ({ location: "header" as const, label: name, linkType: "category" as const, linkValue: slug })),
    ...(shop.hasSale ? [{ location: "header" as const, label: "Sale", linkType: "custom" as const, linkValue: "/products?sale=true" }] : []),
    ...shownPages.map(({ title, slug }) => ({ location: "footer" as const, label: title, linkType: "page" as const, linkValue: slug }))
  ].map((link, sortOrder) => ({ ...link, sortOrder }));

  return { hero, sections, menu, pages, faqs: shop.hasQuestions ? [] : kit.faqs };
};

export type Claim = { part: "hero" | "promise_line" | "story"; text: string };

/** Texts that say something about the shop. An owner has to read them once: only they know whether they are true. */
export const claimsOf = ({ hero, sections }: Pick<Design, "hero" | "sections">): Claim[] => {
  const { heading, description } = wordsOf(hero).content;
  return [
    { part: "hero", text: heading },
    { part: "hero", text: description },
    ...sections.flatMap((section): Claim[] => {
      if (section.type === "promise_line") return ((section.settings as { items?: Array<{ text: string }> }).items ?? []).map(({ text }) => ({ part: "promise_line", text }));
      return section.type === "story" ? [section.title, section.description].flatMap((text) => (text ? [{ part: "story", text }] : [])) : [];
    })
  ];
};

/** The addresses that the samples of a kit need, so that nothing of the owner may stand in their way. */
export const addressesOf = (kit: ShopKit) => ({
  categories: kit.categories.map(({ name }) => slugify(name)),
  collections: kit.collections.map(({ slug }) => slug),
  products: kit.products.map(({ name }) => slugify(name))
});
