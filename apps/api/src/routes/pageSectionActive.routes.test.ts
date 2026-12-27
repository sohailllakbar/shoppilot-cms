import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { onSaleFilter } from "../utils/catalog-filters.js";

/** The storefront's home page question: which sections to show, with which products, and which types the owner has ever saved. */
const asked: Record<string, unknown> = {};
let sections: Record<string, unknown>[] = [];
let productQuestions: { filter: Record<string, unknown>; limit: number; sort: Record<string, number> }[] = [];

vi.mock("../models/pageSection.model.js", async (original) => ({
  ...(await original<object>()),
  PageSectionModel: {
    find: (filter: unknown) => {
      asked.find = filter;
      return { populate: () => ({ sort: async () => sections.map((section) => ({ toObject: () => ({ linkedProducts: [], settings: {}, ...section }) })) }) };
    },
    distinct: async (field: string, filter: unknown) => {
      asked.distinct = [field, filter];
      return ["product_grid", "newsletter"];
    }
  }
}));

const [first, second, third] = ["a", "b", "c"].map((letter) => letter.repeat(24)) as [string, string, string];

const facts = [{ key: "material", type: "text", value: "Sterling silver" }, { key: "ingredients", type: "textarea", value: "A very long list" }];
/** Enough of a product record: it can be read, and one field can be set. */
const aProduct = (_id: string, name: string) => {
  const product: Record<string, unknown> = { _id, name, attributes: facts };
  return Object.defineProperty(product, "set", { value: (field: string, value: unknown) => (product[field] = value), enumerable: false });
};

vi.mock("../models/product.model.js", async (original) => ({
  ...(await original<object>()),
  ProductModel: {
    find: (filter: Record<string, unknown>) => ({
      select: () => ({
        populate: () => ({
          sort: (sort: Record<string, number>) => ({
            limit: async (limit: number) => {
              productQuestions.push({ filter, limit, sort });
              if (filter.isFeatured) return [];
              return [aProduct(first, "First"), aProduct(second, "Second")];
            }
          })
        })
      })
    })
  }
}));

vi.mock("../models/category.model.js", async (original) => ({
  ...(await original<object>()),
  CategoryModel: { findOne: () => ({ select: async () => ({ slug: "lawn" }) }) }
}));

let server: Server;
let base = "";

beforeAll(async () => {
  const { pageSectionRoutes } = await import("./pageSection.routes.js");
  const app = express();
  app.use("/api/page-sections", pageSectionRoutes);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(() => new Promise((done) => server.close(done)));

beforeEach(() => {
  productQuestions = [];
});

type Answer = { sections: { linkedProducts: { name: string; attributes: { key: string }[] }[]; tabs?: { label: string; categorySlug: string; products: unknown[] }[] }[]; savedTypes: string[] };
const ask = async () => ((await (await fetch(`${base}/api/page-sections/active?pageKey=HOME`)).json()) as { data: Answer }).data;

it("gives only visible sections, and names hidden types too", async () => {
  sections = [{ type: "product_grid", title: "New Arrivals", dataSource: "latest_products" }];
  const answer = await ask();

  expect(answer.sections).toHaveLength(1);
  expect(answer.savedTypes).toEqual(["product_grid", "newsletter"]);
  expect(asked.find).toEqual({ pageKey: "home", isActive: true });
  expect(asked.distinct).toEqual(["type", { pageKey: "home" }]);
  // The home page has the newest products already.
  expect(productQuestions).toEqual([]);
});

it("sends chosen products in the owner's order, and asks for live ones only", async () => {
  sections = [{ type: "shop_look", linkedProducts: [second, third, first], settings: { points: [] } }];
  const answer = await ask();

  expect(answer.sections[0]?.linkedProducts.map((product) => product.name)).toEqual(["Second", "First"]);
  expect(productQuestions[0]?.filter).toEqual({ _id: { $in: [second, third, first] }, isActive: true });
});

it("looks for sale and category products in the whole shop, not only in the newest ones", async () => {
  sections = [
    { type: "product_grid", dataSource: "category_products", linkedCategory: { _id: third }, settings: { productsPerRow: "6", carouselRows: "2" } },
    { type: "product_grid", dataSource: "sale_products", settings: { productsPerRow: "500" } }
  ];
  const answer = await ask();

  expect(answer.sections.map((section) => section.linkedProducts.length)).toEqual([2, 2]);
  // A card shows a short fact. The long texts stay on the product page.
  expect(answer.sections[0]?.linkedProducts[0]?.attributes.map(({ key }) => key)).toEqual(["material"]);
  // "New" on a product does not make it cheaper.
  expect(productQuestions[1]?.filter).toEqual({ ...onSaleFilter(), isActive: true });
  expect(productQuestions.map(({ filter, limit }) => [filter.category ?? "sale", filter.isActive, limit])).toEqual([[third, true, 12], ["sale", true, 36]]);
});

it("fills every tab, leaves out empty ones, and survives settings that make no sense", async () => {
  sections = [
    {
      type: "product_tabs",
      settings: {
        tabs: [
          { label: "New", source: "latest_products" },
          { label: "Best", source: "featured_products" },
          { label: "Lawn", source: "category_products", category: third }
        ]
      }
    },
    { type: "product_tabs", settings: { tabs: "broken" } }
  ];
  const answer = await ask();

  expect(answer.sections[0]?.tabs?.map(({ label, categorySlug, products }) => [label, categorySlug, products.length])).toEqual([["New", "", 2], ["Lawn", "lawn", 2]]);
  expect(productQuestions[0]?.sort).toEqual({ createdAt: -1 });
  expect(answer.sections[1]?.tabs).toEqual([]);
});
