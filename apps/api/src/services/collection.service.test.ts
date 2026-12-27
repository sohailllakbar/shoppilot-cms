import { beforeEach, describe, expect, it, vi } from "vitest";

const findOne = vi.fn();
const collections: Array<Record<string, unknown>> = [];
const listQuery = { populate: () => listQuery, sort: () => listQuery, skip: () => listQuery, limit: () => Promise.resolve(collections.map((item) => ({ ...item, toJSON: () => item }))) };

vi.mock("../models/category.model.js", () => ({ CategoryModel: {} }));
vi.mock("../models/collection.model.js", () => ({ CollectionModel: { find: () => listQuery, countDocuments: () => Promise.resolve(collections.length) } }));
vi.mock("../models/product.model.js", () => ({ ProductModel: { findOne } }));

const { listCollections } = await import("./collection.service.js");

const collection = (name: string, image: string) => ({ name, image, sourceType: "featured", linkedCategory: null, linkedProducts: [], productTags: [], filterCategories: [], filterSizes: [], filterColors: [], minPrice: null, maxPrice: null, inStockOnly: false });
const answer = (product: unknown) => {
  const query = { sort: () => query, select: () => query, lean: () => Promise.resolve(product) };
  findOne.mockReturnValueOnce(query);
};

beforeEach(() => {
  vi.clearAllMocks();
  collections.length = 0;
});

describe("the photo of a collection in a list", () => {
  it("takes a photo of one of its live products when it has none", async () => {
    collections.push(collection("Own photo", "own.jpg"), collection("No photo", ""), collection("Nothing at all", ""));
    answer({ images: ["product.jpg"] });
    answer(null);

    const result = await listCollections({ page: 1, limit: 8 } as never);

    expect(result.collections.map((item) => item.coverImage)).toEqual(["own.jpg", "product.jpg", ""]);
    // The collection with its own photo costs no extra question.
    expect(findOne).toHaveBeenCalledTimes(2);
    expect(findOne.mock.calls[0]![0].$and[0]).toMatchObject({ isActive: true, isFeatured: true });
  });
});
