import { describe, expect, it } from "vitest";
import { createNavigationItemSchema } from "../validations/navigation.validation.js";
import { createPageSectionSchema } from "../validations/pageSection.validation.js";
import { claimsOf, designFor, wordsOf, type OwnShop } from "./forShop.js";
import { shopKits } from "./index.js";
import { slugify } from "./parts.js";
import { heroOf } from "./records.js";
import type { ShopKit } from "./types.js";

const kits = Object.values(shopKits);
const otherShop: OwnShop = { categories: ["Clay pots", "Lamps", "Rugs", "Boxes", "Clocks", "Trays", "Baskets"].map((name) => ({ name, slug: slugify(name) })), collections: ["summer-2026"], pages: [{ title: "Who we are", slug: "who-we-are" }], hasQuestions: true, hasSale: false };
const ownShop = (kit: ShopKit): OwnShop => ({ categories: kit.categories.map(({ name }) => ({ name, slug: slugify(name) })), collections: kit.collections.map(({ slug }) => slug), pages: [], hasQuestions: false, hasSale: true });

type Link = { type: string; value: string };
/** Every link in a design, wherever it stands. */
const linksIn = (value: unknown): Link[] => {
  if (!value || typeof value !== "object") return [];
  const link = value as Partial<Link>;
  if (typeof link.type === "string" && typeof link.value === "string" && "label" in value) return [link as Link];
  return Object.values(value).flatMap(linksIn);
};

describe.each(kits.map((kit) => [kit.type, kit] as const))("the design for %s in a shop that is already there", (_type, kit) => {
  it("leads nowhere that this shop does not have", () => {
    const design = designFor(kit, otherShop);
    const pages = new Set([...design.pages, ...otherShop.pages].map(({ slug }) => slug));
    const { buttons, responsive } = wordsOf(design.hero);
    const inHero = [buttons.primary.link, ...(responsive.base.showSecondaryButton ? [buttons.secondary.link] : [])];
    for (const { type, value } of [...inHero, ...linksIn(design.sections)]) {
      if (type === "category") expect(otherShop.categories.map(({ slug }) => slug)).toContain(value);
      else if (type === "collection") expect(otherShop.collections).toContain(value);
      else if (type === "page" && !value.startsWith("/")) expect(pages).toContain(value);
    }
    expect(design.sections.flatMap(({ linkedProducts }) => linkedProducts ?? [])).toEqual([]);
    expect(design.menu.filter(({ location }) => location === "header").map(({ label }) => label)).toEqual(["New in", "Clay pots", "Lamps", "Rugs", "Boxes", "Clocks", "Trays"]);
    expect(design.menu.at(-1)).toMatchObject({ location: "footer", label: "Who we are" });
    expect(design.faqs).toEqual([]);
  });

  it("can be saved like something an owner made", () => {
    for (const design of [designFor(kit, otherShop), designFor(kit, ownShop(kit))]) {
      for (const section of design.sections) expect(createPageSectionSchema.safeParse({ body: section }).success, section.type).toBe(true);
      for (const link of design.menu) expect(createNavigationItemSchema.safeParse({ body: link }).success, link.label).toBe(true);
      expect(design.sections.length).toBeGreaterThan(5);
      expect(claimsOf(design).length).toBeGreaterThan(3);
    }
  });

  it("keeps the kit's own links where the shop has the same categories", () => {
    const { hero, sections, menu } = designFor(kit, ownShop(kit));
    expect(hero).toEqual(heroOf(kit));
    const needs = (list: Array<{ type: string }>) => list.filter(({ type }) => type === "need_links").length;
    expect(needs(sections)).toBe(needs(kit.home));
    expect(menu.some(({ label }) => label === "Sale")).toBe(true);
  });

  it("does not write over a page that the owner has", () => {
    const [about, ...rest] = kit.pages;
    const design = designFor(kit, { ...otherShop, pages: [{ title: "Our own words", slug: about!.slug }] });
    expect(design.pages).toEqual(rest);
    expect(design.menu.filter(({ linkValue }) => linkValue === about!.slug).map(({ label }) => label)).toEqual(["Our own words"]);
  });
});
