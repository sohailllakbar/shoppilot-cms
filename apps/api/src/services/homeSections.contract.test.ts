import { describe, expect, it } from "vitest";
import { standardHomeSections } from "../../../../packages/shared/src/homeSections";

const content = { savedTypes: [] as string[], categoriesWithPhoto: 3, products: 8, reviews: 2 };

describe("home page sections a store gets by itself", () => {
  it("a new store with products is never an empty page", () => {
    expect(standardHomeSections(content)).toEqual(["category_grid", "product_grid", "reviews", "newsletter"]);
  });

  it("shows nothing it has no content for, and no lonely category tile", () => {
    expect(standardHomeSections({ ...content, categoriesWithPhoto: 1, products: 0, reviews: 0 })).toEqual(["newsletter"]);
  });

  it("the owner's saved section replaces the standard one, also when it is hidden", () => {
    expect(standardHomeSections({ ...content, savedTypes: ["newsletter"] })).not.toContain("newsletter");
    expect(standardHomeSections({ ...content, savedTypes: ["reviews"] })).not.toContain("reviews");
    expect(standardHomeSections({ ...content, savedTypes: ["product_grid"] })).toEqual(["reviews", "newsletter"]);
  });

  it("adds no category tiles to a home page the owner has started to design", () => {
    for (const type of ["category_grid", "collection_grid", "product_grid"]) {
      expect(standardHomeSections({ ...content, savedTypes: [type] })).not.toContain("category_grid");
    }
  });
});
