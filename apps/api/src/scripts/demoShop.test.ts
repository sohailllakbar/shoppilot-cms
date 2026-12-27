import { afterEach, expect, it, vi } from "vitest";
import { StoreModel } from "../models/store.model.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { createPageSectionSchema } from "../validations/pageSection.validation.js";
import { barMessages, homeSections, menuLinks, productFields, removeDemoShop } from "./demoShop.js";
import { about, collections, look, products, sale } from "./demoShopContent.js";

afterEach(() => void vi.restoreAllMocks());

const setUp = (store: object | null) => {
  vi.spyOn(StoreModel, "findOne").mockReturnValue(Promise.resolve(store) as never);
  const removedStores = vi.spyOn(StoreModel, "deleteOne").mockReturnValue(Promise.resolve({}) as never);
  const removedRecords = tenantScopedModels.map((model) => vi.spyOn(model.collection, "deleteMany").mockResolvedValue({ acknowledged: true, deletedCount: 0 }));
  return { removedStores, removedRecords };
};

it.each([{ isDemo: false }, { isDemo: undefined }, {}])("never touches a shop without the demo mark", async (mark) => {
  const { removedStores, removedRecords } = setUp({ _id: "real", name: "A real shop", ...mark });
  await expect(removeDemoShop("a-real-shop")).rejects.toThrow("is a real shop, not a demo. Nothing was changed.");
  expect(removedStores).not.toHaveBeenCalled();
  for (const removed of removedRecords) expect(removed).not.toHaveBeenCalled();
});

it("removes only what belongs to the demo shop", async () => {
  const { removedStores, removedRecords } = setUp({ _id: "demo-id", name: "Demo", isDemo: true });
  await expect(removeDemoShop("demo")).resolves.toBe(true);
  for (const removed of removedRecords) expect(removed.mock.calls).toEqual([[{ storeId: "demo-id" }]]);
  expect(removedStores.mock.calls).toEqual([[{ _id: "demo-id", isDemo: true }]]);
});

it("does nothing when there is no demo shop", async () => {
  const { removedStores } = setUp(null);
  await expect(removeDemoShop("demo")).resolves.toBe(false);
  expect(removedStores).not.toHaveBeenCalled();
});

it("has products that can be bought: every size once, and the stock adds up", () => {
  const made = products.map(productFields);
  expect(new Set(made.map((product) => product.slug)).size).toBe(products.length);
  for (const product of made) {
    expect(new Set(product.variants.map((variant) => variant.optionSignature)).size).toBe(product.variants.length);
    if (product.variants.length) expect(product.stock).toBe(product.variants.reduce((sum, variant) => sum + variant.stock, 0));
  }
  expect(made.find((product) => product.name === "Formal Cotton Shirt")?.variants).toHaveLength(12);
  expect(made.filter((product) => product.stock === 0).map((product) => product.name)).toEqual(["Woven Leather Handbag"]);
});

it("fills the home page with parts that the admin can open and save again", () => {
  for (const section of homeSections(() => "64b000000000000000000001")) expect(createPageSectionSchema.safeParse({ body: section }).error?.issues ?? [], section.type).toEqual([]);
});

it("has no link or name that leads nowhere", () => {
  const names = products.map((product) => product.name);
  const slugs = { category: ["eastern-wear", "women", "men", "shoes-and-bags"], collection: [...collections, sale.collection].map((collection) => collection.slug), page: [about.slug], custom: ["/products?sort=newest"] };
  for (const link of menuLinks) expect(slugs[link.linkType]).toContain(link.linkValue);
  const addresses = [...barMessages.map((message) => message.href), ...homeSections((name) => name).map((section) => ("buttonLink" in section ? section.buttonLink : undefined))];
  for (const address of addresses) if (address && address !== "/products") expect([...slugs.collection.map((slug) => `/collections/${slug}`), `/pages/${about.slug}`]).toContain(address);
  const needs = homeSections((name) => name).find((section) => section.type === "need_links")?.settings as { items: Array<{ link: { type: "category" | "collection"; value: string } }> };
  for (const { link } of needs.items) expect(slugs[link.type]).toContain(link.value);
  for (const name of [...collections, sale.collection].flatMap((collection) => collection.products).concat(look.points.map((point) => point.product))) expect(names).toContain(name);
});
