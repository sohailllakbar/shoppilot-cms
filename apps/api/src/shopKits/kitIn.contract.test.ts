import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shopKits } from "./index.js";
import { kitIn } from "./kitIn.js";
import { slugify } from "./parts.js";
import { placeOf, places } from "./places.js";
import { categoryFields, heroOf, menuLinks, productFields } from "./records.js";
import type { ShopKit } from "./types.js";

const kits = Object.values(shopKits);
const london = placeOf("United Kingdom");
const newYork = placeOf("United States");
/** What the code reads, and nobody else. */
const notWords = new Set(["type", "id", "key", "optionId", "optionSignature", "highlightStyle"]);
const textsIn = (value: unknown): string[] =>
  typeof value === "string" ? (value.startsWith("https://") ? [] : [value]) : value && typeof value === "object" ? Object.entries(value).flatMap(([key, each]) => (notWords.has(key) ? [] : textsIn(each))) : [];
/** Every word that a shopper or the owner reads, without addresses of photos. */
const wordsOf = (kit: ShopKit) => {
  const { demo: _demo, look: _look, type: _type, ...own } = kit;
  return textsIn([own, heroOf(kit).config, kit.products.map((product, index) => productFields(kit, product, index)), kit.categories.map(categoryFields), menuLinks(kit)]).join("\n");
};
const chartOf = (kit: ShopKit, key: string) => kit.categories.find((category) => category.key === key)!.sizeChart!;

it("both halves of the project know the same habits", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  expect(read("../utils/habits.ts")).toBe(read("../../../../packages/shared/src/habits.ts"));
});

it("a shop in Pakistan opens exactly as it always did", () => {
  for (const kit of kits) expect(kitIn(kit, placeOf("Pakistan"))).toEqual(kit);
});

describe("a shop in London", () => {
  it.each(kits.map((kit) => [kit.type, kit] as const))("with %s says nothing from Pakistan", (_type, kit) => {
    const found = wordsOf(kitIn(kit, london)).match(/\b(saree|gharara|dupatta|lawn|eid|mehndi|nikah|eastern|cash on delivery|when it arrives|color|jewelry|fl oz|PKR|Rs)\b/i);
    expect(found?.[0] ?? "").toBe("");
  });

  it("has the sizes that stand on a box there", () => {
    const shoes = kitIn(shopKits.shoes, london);
    expect(chartOf(shoes, "sneakers").columns).toEqual(["Foot length", "EU", "US"]);
    expect(chartOf(shoes, "sneakers").rows[4]).toEqual(["6.5", "25.4", "40", "8.5"]);
    expect(shoes.products.flatMap(({ sizes = [] }) => sizes).every((size) => Number(size) < 12)).toBe(true);
    const rings = kitIn(shopKits.jewellery, london);
    expect(chartOf(rings, "rings").rows[2]).toEqual(["N ½", "17.3 mm", "54.4 mm", "7"]);
    expect(rings.products.find(({ name }) => name === "Solitaire Ring")!.sizes).toContain("N ½");
  });
});

describe("a shop in New York", () => {
  it.each(kits.map((kit) => [kit.type, kit] as const))("with %s is American in every word", (type, kit) => {
    const found = wordsOf(kitIn(kit, newYork)).match(/\b(\w*colour\w*|grey|jewellery|trousers|waistcoat|favourites?|parcels?|courier|centimetres?|metres?|\d+(\.\d+)? (cm|ml|kg|degrees)|saree|gharara|dupatta|lawn|eid|mehndi|nikah|eastern|cash on delivery|when it arrives)\b/i);
    expect(found?.[0] ?? "").toBe("");
    if (type !== "jewellery") expect(wordsOf(kitIn(kit, newYork)).match(/\b\d+(\.\d+)? g\b/)?.[0] ?? "").toBe("");
  });

  it("keeps the meaning of every measure", () => {
    const women = chartOf(kitIn(shopKits.clothes, newYork), "women");
    expect([women.unit, women.rows[0]]).toEqual(["in", ["S", "34.5", "28.5", "37"]]);
    const sneakers = chartOf(kitIn(shopKits.shoes, newYork), "sneakers");
    expect([sneakers.columns, sneakers.rows[4]]).toEqual([["Foot length", "UK", "EU"], ["8.5", "10", "6.5", "40"]]);
    expect(new Set(sneakers.rows.map(([, foot]) => foot)).size).toBe(sneakers.rows.length);
    expect(wordsOf(kitIn(shopKits.clothes, newYork))).toContain("Machine wash in cold water.");
    const texts = wordsOf(kitIn(shopKits.home, newYork));
    expect(texts).toContain("2 × 17.5 × 17.5 in");
    expect(wordsOf(kitIn(shopKits.perfume, newYork))).toContain("1.7 fl oz");
  });

  it("names a colour and a ring as its admin does", () => {
    const shirt = kitIn(shopKits.clothes, newYork).products.find(({ colors }) => colors)!;
    expect(productFields(kitIn(shopKits.clothes, newYork), shirt, 0).options.map(({ name }) => name)).toEqual(["Size", "Color"]);
    expect(productFields(shopKits.clothes, shopKits.clothes.products.find(({ colors }) => colors)!, 0).options.map(({ name }) => name)).toEqual(["Size", "Colour"]);
  });
});

it("every country has shops whose names and addresses fit together", () => {
  for (const place of places) {
    for (const kit of kits.map((each) => kitIn(each, place))) {
      const names = new Set(kit.products.map(({ name }) => name));
      const where = `${kit.type} in ${place.country}`;
      for (const name of [...kit.collections.flatMap(({ products }) => products), ...kit.products.flatMap(({ goesWith = [] }) => goesWith)]) expect(names, where).toContain(name);
      const leads = new Set([...kit.categories.map(({ name }) => slugify(name)), ...kit.collections.map(({ slug }) => slug), ...kit.pages.map(({ slug }) => slug)]);
      for (const { linkValue } of menuLinks(kit)) if (!linkValue.startsWith("/")) expect(leads, where).toContain(linkValue);
      for (const product of kit.products) for (const size of product.sizes ?? []) expect(slugify(size), `${where}: ${product.name}`).not.toBe("");
    }
  }
});
