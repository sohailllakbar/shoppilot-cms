import { describe, expect, it } from "vitest";
import { findStoreTypes } from "../../../../packages/shared/src/findStoreType";
import { createDefaultWordsPanel } from "../../../../packages/shared/src/heroSplit/defaults";
import { createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { storeLooks } from "../../../../packages/shared/src/storeLook";
import { cardFact, defaultStoreTypeId, isColourName, storeType, storeTypes } from "../../../../packages/shared/src/storeTypes";
import { startersFor } from "../../../admin/app/categories/[id]/size-chart/chartGrid";
import { choicesTitle, findProblem, emptyProductForm, namedOption, productPayload } from "../../../admin/app/products/productData";
import { storeTypeIds } from "../models/settings.model.js";
import { buildCatalogFilters } from "../utils/catalog-filters.js";
import { updateSettingsSchema } from "../validations/settings.validation.js";
import { createProductSchema } from "../validators/product.validation.js";
import { defaultHero } from "./heroSection.service.js";
import { productCopyPrompt } from "./productAi.service.js";
import { defaultSettings } from "./settings.service.js";

const savedAs = { text: "text", choice: "select", choices: "multiSelect", long: "textarea", yes: "boolean" } as const;
const words = (type: (typeof storeTypes)[number]) => JSON.stringify({ ...type, id: "", look: "", name: "", examples: "" });

describe("the kinds of stores", () => {
  it("saves every kind, and nothing else", () => {
    expect(storeTypes.map((type) => type.id)).toEqual([...storeTypeIds]);
    expect(updateSettingsSchema.safeParse({ body: { storeType: "perfume" } }).success).toBe(true);
    expect(updateSettingsSchema.safeParse({ body: { storeType: "cars" } }).error?.issues[0]?.message).toMatch(/what you sell/i);
  });

  it("leaves a shop that was never asked as it is", () => {
    expect(defaultSettings.storeType).toBe(defaultStoreTypeId);
    expect(storeType(undefined).id).toBe(defaultStoreTypeId);
    expect(storeType("gone").id).toBe(defaultStoreTypeId);
  });

  it.each(storeTypes)("$id: every question has its own key, and everything it names exists", (type) => {
    const keys = type.facts.map((fact) => fact.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const key of type.cardFacts) expect(keys).toContain(key);
    expect(storeLooks.map((look) => look.id)).toContain(type.look);
    expect(type.categoryExamples.length).toBeGreaterThan(1);
    if (type.color) expect(isColourName(type.color.name)).toBe(true);
    if (type.size) expect(type.size.name).toMatch(/\bsize\b/i);
    if (type.hasSizeChart) expect(startersFor(type.id).length).toBeGreaterThan(0);
    expect(choicesTitle(type)).toMatch(/stock$/i);
  });

  it.each(storeTypes)("$id: a product with every question answered can be saved, and shoppers can filter by the short answers", (type) => {
    const attributes = type.facts.map(({ key, label, kind, suggestions, example }, order) => ({
      id: `fact-${key}`, key, label, type: savedAs[kind], groupLabel: "", measurement: null, unit: "", showOnStorefront: true, useForVariants: false, order, source: "custom" as const,
      value: kind === "yes" ? true : kind === "choices" ? suggestions!.slice(0, 2) : kind === "choice" ? suggestions![0]! : example ?? "Words"
    }));
    const form = { ...emptyProductForm(), name: type.productExample, category: "6a5000000000000000000001", price: "1200", stock: "3", attributes };
    expect(findProblem(form)).toBeNull();
    const read = createProductSchema.safeParse({ body: productPayload(form) });
    expect(read.error?.issues ?? []).toEqual([]);
    const saved = read.data!.body.attributes;
    expect(saved).toHaveLength(type.facts.length);

    const offered = buildCatalogFilters([{ price: 1, attributes: saved }, { price: 1, attributes: saved }, { price: 2 }]).attributes;
    expect(offered.length).toBeGreaterThan(0);
    for (const { key } of offered) expect(type.facts.find((fact) => fact.key === key)?.kind).not.toBe("long");
    if (type.cardFacts.length) expect(cardFact(type, saved)).not.toBe("");
  });

  it("finds the kind of shop in the words of the owner", () => {
    const first = (text: string) => findStoreTypes(text)[0]?.id;
    expect(["abayas and hijabs", "Handmade candles", "mobile cover", "lipsticks", "gold rings", "leather bags", "oud", "shampoo", "honey"].map(first)).toEqual(["clothes", "home", "electronics", "skincare", "jewellery", "shoes", "perfume", "haircare", "other"]);
    // While somebody is still typing.
    expect([first("sne"), first("earb"), first("dresses"), first("batteries")]).toEqual(["shoes", "electronics", "clothes", "electronics"]);
    expect([findStoreTypes(""), findStoreTypes("xyz"), findStoreTypes("a")]).toEqual([[], [], []]);
  });

  it("never talks about clothes in another shop", () => {
    for (const type of storeTypes.filter(({ id }) => id !== "clothes")) expect(words(type), type.id).not.toMatch(/fabric|dress|\bsuit|shirt|sleeve|stitch|lawn|fashion/i);
  });

  it("starts every shop with words that fit what it sells", () => {
    const { storeName, storeTagline, storeDescription, metaTitle, metaDescription, announcementText } = defaultSettings;
    const first = [createDefaultConfig().content, createDefaultWordsPanel().content, defaultHero("home"), { storeName, storeTagline, storeDescription, metaTitle, metaDescription, announcementText }];
    expect(JSON.stringify(first)).not.toMatch(/fashion|clothing|wardrobe|outfit|occasion wear|styles|free delivery/i);
  });

  it("does not let the AI promise what a shop must not promise", () => {
    for (const id of storeTypeIds) expect(productCopyPrompt(id)).toMatch(/never invent/);
    expect(productCopyPrompt("skincare")).toMatch(/Never promise a medical effect/);
    expect(productCopyPrompt("jewellery")).not.toMatch(/fit, look/);
  });

  it("treats metals and shades like colours", () => {
    expect(namedOption("Shade")).toMatchObject({ key: "color", type: "color", name: "Shade" });
    expect(namedOption("Bottle size")).toMatchObject({ key: "size", type: "button" });
    expect(namedOption("Scent").key).toBe("scent");
    expect(isColourName("Metallic print")).toBe(false);
  });

  it("shows one short fact below a name, and none that is hidden", () => {
    const jewellery = storeType("jewellery");
    expect(cardFact(jewellery, [{ key: "material", type: "select", value: " Sterling silver " }])).toBe("Sterling silver");
    expect(cardFact(jewellery, [{ key: "material", type: "select", value: "Gold", showOnStorefront: false }, { key: "stone", type: "select", value: "Pearl" }])).toBe("Pearl");
    expect(cardFact(storeType("skincare"), [{ key: "helps-with", type: "multiSelect", value: ["Dryness", "Shine", "Dull skin"] }])).toBe("For dryness and shine");
    expect(cardFact(storeType("clothes"), [{ key: "fabric", type: "select", value: "Cotton" }])).toBe("");
    expect(cardFact(jewellery, undefined)).toBe("");
  });
});
