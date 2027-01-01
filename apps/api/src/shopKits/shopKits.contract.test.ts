import { describe, expect, it } from "vitest";
import { storeLook } from "../../../../packages/shared/src/storeLook";
import { storeType, storeTypes } from "../../../../packages/shared/src/storeTypes";
import { barMessages } from "../scripts/demoShop.js";
import { createProductSchema } from "../validators/product.validation.js";
import { createPageSectionSchema } from "../validations/pageSection.validation.js";
import { splitConfigSchema } from "../validations/heroSplit.validation.js";
import { heroConfigSchema } from "../validations/heroTextOverImage.validation.js";
import { buttonCorners } from "./heroes.js";
import { shopKits } from "./index.js";
import { kitIn } from "./kitIn.js";
import { slugify } from "./parts.js";
import { placeOf } from "./places.js";
import { categoryFields, forDemo, heroOf, homeSections, menuLinks, productFields } from "./records.js";
import type { KitHero } from "./types.js";
import { kitWords } from "./words.js";

const anId = "64b000000000000000000001";
const kits = Object.values(shopKits);
/** As they are written, and as they open in a country with other words, sizes and ways to pay. */
const shops = [...kits.map((kit) => [kit.type, kit] as const), ...["United Kingdom", "United States"].flatMap((country) => kits.map((kit) => [`${kit.type} in the ${country}`, kitIn(kit, placeOf(country))] as const))];
/** The words of a hero. The rest are settings that are switched off. */
const contentOf = (hero: KitHero) => (hero.style === "split" ? hero.config.panels.map((panel) => (panel.kind === "words" ? panel.content : panel.altText)) : [hero.config.content, hero.config.background.altText]);

it("knows every trade that an owner can choose", () => {
  expect(Object.keys(shopKits).sort()).toEqual(storeTypes.map(({ id }) => id).sort());
  for (const [id, kit] of Object.entries(shopKits)) expect(kit.type).toBe(id);
});

it("uses the same words as the admin for sizes, colours and questions", () => {
  for (const type of storeTypes) {
    const words = kitWords[type.id as keyof typeof kitWords];
    expect(words.facts, type.id).toEqual(Object.fromEntries(type.facts.map((fact) => [fact.key, [fact.label, fact.kind]])));
    expect([words.size, words.color], type.id).toEqual([type.size?.name ?? "Size", type.color?.name ?? "Colour"]);
  }
  for (const [id, corner] of Object.entries(buttonCorners)) expect(`${corner}px`, id).toBe(storeLook(id).corners.button);
});

describe.each(shops)("the %s shop", (_name, kit) => {
  const { type } = kit;
  const names = kit.products.map((product) => product.name);
  const made = kit.products.map((product, index) => productFields(kit, product, index));
  const { collection: saleCollection } = kit.demo.sale;
  const addresses = {
    category: kit.categories.map(({ name }) => slugify(name)),
    collection: kit.collections.map(({ slug }) => slug),
    page: [...kit.pages.map(({ slug }) => slug), "/products"],
    custom: ["/products?sort=newest", "/contact", "/faqs"]
  };

  it("wears the look and one pair of colours that belong to its trade", () => {
    const look = storeLook(kit.look);
    expect(kit.look).toBe(storeType(type).look);
    expect(look.pairs.map(({ primary, secondary }) => ({ primary, secondary }))).toContainEqual(kit.colours);
  });

  it("has products that the admin accepts, that can be bought, and whose stock adds up", () => {
    expect(new Set(made.map((product) => product.slug)).size).toBe(names.length);
    expect(names.length).toBeGreaterThanOrEqual(12);
    made.forEach((product, index) => {
      const read = createProductSchema.safeParse({ body: { ...product, category: anId, goesWith: [] } });
      expect(read.error?.issues ?? [], product.name).toEqual([]);
      expect(new Set(product.variants.map((variant) => variant.optionSignature)).size).toBe(product.variants.length);
      if (product.variants.length) expect(product.stock).toBe(product.variants.reduce((sum, variant) => sum + variant.stock, 0));
      expect(kit.categories.map(({ key }) => key)).toContain(kit.products[index]!.category);
      expect(product.images.length, product.name).toBeGreaterThan(0);
      for (const image of product.images) expect(image).toMatch(/^https:\/\/images\.unsplash\.com\/photo-[\w-]+(\?|$)/);
    });
    for (const { key } of kit.categories) expect(kit.products.filter((product) => product.category === key).length, key).toBeGreaterThanOrEqual(2);
  });

  it("answers the first questions of its trade, and only questions that exist", () => {
    const { facts, points } = storeType(type);
    for (const product of [...kit.products, ...forDemo(kit).products]) {
      const answered = Object.keys(product.answers ?? {});
      expect(answered.filter((key) => !facts.some((fact) => fact.key === key)), product.name).toEqual([]);
      for (const [key, answer] of Object.entries(product.answers ?? {})) expect(Array.isArray(answer), `${product.name}: ${key}`).toBe(facts.find((fact) => fact.key === key)!.kind === "choices");
    }
    if (points.length) expect(kit.products.filter((product) => points.some((key) => product.answers?.[key])).length).toBeGreaterThan(names.length * 0.6);
  });

  it("has a size chart that knows the sizes, where the trade has one", () => {
    for (const category of kit.categories) {
      const chart = categoryFields(category, 0).sizeChart;
      if (!chart) continue;
      for (const row of chart.rows) expect(row.values).toHaveLength(chart.columns.length);
      const sizes = kit.products.filter((product) => product.category === category.key).flatMap((product) => product.sizes ?? []);
      for (const size of sizes) expect(chart.rows.map((row) => row.size), category.name).toContain(size);
    }
  });

  it("has a home page and a hero that the admin can open and save again", () => {
    for (const section of homeSections(kit, () => anId)) expect(createPageSectionSchema.safeParse({ body: section }).error?.issues ?? [], section.type).toEqual([]);
    const hero = heroOf(kit);
    const read = hero.style === "split" ? splitConfigSchema.safeParse(hero.config) : heroConfigSchema.safeParse(hero.config);
    expect(read.error?.issues ?? []).toEqual([]);
  });

  it("has no link and no name that leads nowhere", () => {
    const links: Array<{ type: string; value: string }> = [];
    const collect = (value: unknown): void => {
      if (!value || typeof value !== "object") return;
      if ("type" in value && "value" in value && "label" in value && typeof value.value === "string" && value.type !== "none") links.push(value as (typeof links)[number]);
      Object.values(value).forEach(collect);
    };
    collect(kit.home);
    collect(heroOf(kit).config);
    expect(links.length).toBeGreaterThan(3);
    for (const link of links) expect(addresses[link.type as keyof typeof addresses], `${link.type} ${link.value}`).toContain(link.value);
    const withSale = { ...addresses, collection: [...addresses.collection, saleCollection.slug] };
    for (const link of menuLinks(kit, saleCollection)) expect(withSale[link.linkType], link.label).toContain(link.linkValue);
    for (const { href } of barMessages(kit)) if (href) expect(href).toBe(`/collections/${saleCollection.slug}`);
    const named = [
      ...[...kit.collections, saleCollection].flatMap((collection) => collection.products),
      ...kit.products.flatMap((product) => product.goesWith ?? []),
      ...kit.home.flatMap((section) => section.linkedProducts ?? []),
      ...kit.demo.reviews.map(([product]) => product),
      kit.demo.newReview[0],
      kit.demo.soldOut
    ];
    for (const name of named) expect(names).toContain(name);
    for (const product of kit.products) expect(product.goesWith ?? []).not.toContain(product.name);
    expect(made.filter((product) => product.stock === 0).map((product) => product.name)).toEqual([kit.demo.soldOut]);
  });

  it("promises nothing that a new owner did not say", () => {
    const { demo: _, ...own } = kit;
    const words = JSON.stringify([own.tagline, own.description, own.metaDescription, own.home, own.pages, own.faqs, own.categories, own.collections, contentOf(heroOf(kit)), own.products.map(({ short, text, answers, photoStory }) => [short, text, answers, photoStory])]);
    const promise = /\b\d+\s*(working )?days?\b|free delivery|money back|guarantee|dermatologist|clinically|lifetime|cure|heals?\b|\b1[48]k\b|since \d{4}/i;
    expect(promise.exec(words)?.[0] ?? "").toBe("");
    expect(own.pages[0]).toMatchObject({ slug: "about-us" });
  });
});
