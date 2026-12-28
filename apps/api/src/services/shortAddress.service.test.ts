import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { PageModel } from "../models/page.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { getSeoPage } from "./seo.service.js";

/** What the shop has. Hidden collections and drafts must not count, so the question itself is checked too. */
const shopHas = (has: { collections?: string[]; categories?: string[]; pages?: string[]; products?: string[] }) => {
  const answer = (slugs: string[] = [], live: Record<string, unknown>) => ((filter: Record<string, unknown>) => {
    expect(filter).toMatchObject(live);
    return Promise.resolve(slugs.includes(filter.slug as string) ? { _id: "1" } : null);
  }) as never;
  vi.spyOn(CollectionModel, "exists").mockImplementation(answer(has.collections, { isActive: true }));
  vi.spyOn(CategoryModel, "exists").mockImplementation(answer(has.categories, { isActive: true }));
  vi.spyOn(PageModel, "exists").mockImplementation(answer(has.pages, { status: "published" }));
  const record = (slugs: string[] = [], live: Record<string, unknown>) => ((filter: Record<string, unknown>) => {
    expect(filter).toMatchObject(live);
    return { select: () => ({ lean: async () => (slugs.includes(filter.slug as string) ? { _id: "1", name: "X", title: "X", images: [], variants: [], stock: 1, price: 1 } : null) }) };
  }) as never;
  vi.spyOn(CollectionModel, "findOne").mockImplementation(record(has.collections, { isActive: true }));
  vi.spyOn(CategoryModel, "findOne").mockImplementation(record(has.categories, { isActive: true }));
  vi.spyOn(PageModel, "findOne").mockImplementation(record(has.pages, { status: "published" }));
  vi.spyOn(ProductModel, "findOne").mockImplementation(record(has.products, { isActive: true }));
  vi.spyOn(ReviewModel, "aggregate").mockResolvedValue([] as never);
};

describe("a short address, as owners write in a banner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(SettingsModel, "findOne").mockReturnValue({ select: () => ({ lean: async () => ({ storeName: "Noor" }) }) } as never);
  });

  const leadsTo = async (path: string) => {
    const { found, movedTo } = await getSeoPage(path);
    expect(found).toBe(movedTo !== "");
    return movedTo;
  };

  it("leads to the collection, category or page of that name", async () => {
    shopHas({ collections: ["sale", "eid"], categories: ["eid", "shoes"], pages: ["about-us", "shipping"] });
    expect(await leadsTo("/sale")).toBe("/collections/sale");
    expect(await leadsTo("/Eid/")).toBe("/collections/eid");
    expect(await leadsTo("/shoes")).toBe("/categories/shoes");
    expect(await leadsTo("/shipping")).toBe("/pages/shipping");
  });

  it("means the usual thing when the shop has none", async () => {
    shopHas({});
    expect(await leadsTo("/sale")).toBe("/products?sale=true");
    expect(await leadsTo("/new-arrivals")).toBe("/products?sort=newest");
    expect(await leadsTo("/shipping")).toBe("/delivery");
  });

  it("is a missing page for everything else", async () => {
    shopHas({ collections: ["eid"] });
    for (const path of ["/nothing-here", "/constructor", "/sale/eid", "/shop/eid", "//evil.com", "/%2F%2Fevil.com"]) expect(await leadsTo(path)).toBe("");
  });

  it("follows links of the shop's old platform, when the page exists here", async () => {
    shopHas({ products: ["lawn-kurta"], categories: ["kurtas"], collections: ["eid"] });
    expect(await getSeoPage("/product/lawn-kurta/")).toMatchObject({ found: true, movedTo: "/products/lawn-kurta", movedForGood: true });
    expect(await getSeoPage("/collections/kurtas")).toMatchObject({ found: true, movedTo: "/categories/kurtas", movedForGood: false });
    expect(await leadsTo("/collections/eid/products/lawn-kurta")).toBe("/products/lawn-kurta");
    expect(await leadsTo("/product-category/clothing/eid")).toBe("/collections/eid");
    expect(await leadsTo("/shop")).toBe("/products");
    for (const path of ["/product/sold-long-ago", "/collections/nothing", "/product-category/nothing"]) expect(await leadsTo(path)).toBe("");
    // A real collection stays what it is.
    expect(await getSeoPage("/collections/eid")).toMatchObject({ found: true, movedTo: "", movedForGood: false });
  });

  it("never replaces a real page", async () => {
    shopHas({ collections: ["products", "cart", "delivery"] });
    for (const path of ["/", "/products", "/cart", "/delivery"]) expect(await getSeoPage(path)).toMatchObject({ found: true, movedTo: "" });
  });
});
