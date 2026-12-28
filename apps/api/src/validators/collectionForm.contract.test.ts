import { describe, expect, it } from "vitest";
import { collectionPayload, emptyCollection, findProblem, formFromCollection, previewPath, sources } from "../../../admin/app/collections/collectionData";
import { collectionSourceTypes } from "../models/collection.model.js";
import { createCollectionSchema } from "./collection.validation.js";
import { listProductsSchema } from "./product.validation.js";

const id = (last: string) => `665f1a2b3c4d5e6f7a8b9c0${last}`;
const product = (last: string) => ({ _id: id(last), name: `Product ${last}`, images: [], isActive: true });
const filled = { ...emptyCollection, name: "Eid gifts", linkedCategory: id("a"), picked: [product("1"), product("2")], productTags: "eid, Gift , eid", filterCategories: [id("b")], minPrice: "500", maxPrice: "3000", filterSizes: "M, L", filterColors: "Black" };

describe("the collection form of the admin", () => {
  it("offers every kind of collection the API knows", () => {
    expect(sources.map((source) => source.id).sort()).toEqual([...collectionSourceTypes].sort());
  });

  it.each(collectionSourceTypes)("sends what the API accepts for %s, and only the rules of that kind", (sourceType) => {
    const form = { ...filled, sourceType };
    expect(findProblem(form)).toBe("");
    const sent = collectionPayload(form);
    const { body } = createCollectionSchema.parse({ body: sent });
    expect(body).toMatchObject(sent);
    expect(body.slug).toBe("eid-gifts");
    expect(Boolean(body.linkedCategory)).toBe(sourceType === "category");
    expect(body.linkedProducts).toEqual(sourceType === "manual" ? [id("1"), id("2")] : []);
    expect(body.productTags).toEqual(sourceType === "tag" ? ["eid", "Gift"] : []);
    // Products somebody chose by hand must not disappear because of a price.
    expect(body.maxPrice).toBe(sourceType === "manual" ? null : 3000);
  });

  it("shows a saved collection as it was filled in", () => {
    const sent = { ...collectionPayload({ ...filled, sourceType: "manual" }), linkedProducts: [id("2"), id("9"), id("1")] };
    // The products come in any order, and one of them was deleted.
    expect(formFromCollection(sent as never, [product("1"), product("2")]).picked.map(({ name }) => name)).toEqual(["Product 2", "Product 1"]);
  });

  it("says in plain words what is missing", () => {
    expect(findProblem({ ...emptyCollection, name: "Eid" })).toMatch(/at least one product/);
    expect(findProblem({ ...emptyCollection, name: "Eid", sourceType: "category" })).toMatch(/which category/);
    expect(findProblem({ ...filled, sourceType: "sale", minPrice: "abc" })).toMatch(/only have numbers/);
    expect(findProblem({ ...filled, sourceType: "sale", minPrice: "5000" })).toMatch(/higher than/);
    expect(findProblem({ ...filled, slug: "Eid Gifts" })).toMatch(/web address/);
  });

  it("only previews what the product list can answer", () => {
    const simple = { ...filled, filterCategories: [], filterSizes: "", filterColors: "" };
    const path = previewPath({ ...simple, sourceType: "category", inStockOnly: true })!;
    expect(listProductsSchema.parse({ query: Object.fromEntries(new URL(path, "http://x").searchParams) }).query).toMatchObject({ category: id("a"), minPrice: 500, maxPrice: 3000, inStockOnly: true, isActive: true });
    expect(previewPath({ ...filled, sourceType: "sale" })).toBeNull();
    expect(previewPath({ ...simple, sourceType: "sale", minPrice: "5000" })).toBeNull();
    expect(previewPath({ ...simple, sourceType: "tag" })).toBeNull();
  });
});
