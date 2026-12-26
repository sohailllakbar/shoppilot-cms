import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { PageModel } from "../models/page.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { getSeoPage } from "./seo.service.js";

/** What the shop has. Hidden collections and drafts must not count, so the question itself is checked too. */
const shopHas = (has: { collections?: string[]; categories?: string[]; pages?: string[] }) => {
  const answer = (slugs: string[] = [], live: Record<string, unknown>) => ((filter: Record<string, unknown>) => {
    expect(filter).toMatchObject(live);
    return Promise.resolve(slugs.includes(filter.slug as string) ? { _id: "1" } : null);
  }) as never;
  vi.spyOn(CollectionModel, "exists").mockImplementation(answer(has.collections, { isActive: true }));
  vi.spyOn(CategoryModel, "exists").mockImplementation(answer(has.categories, { isActive: true }));
  vi.spyOn(PageModel, "exists").mockImplementation(answer(has.pages, { status: "published" }));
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

  it("never replaces a real page", async () => {
    shopHas({ collections: ["products", "cart", "delivery"] });
    for (const path of ["/", "/products", "/cart", "/delivery"]) expect(await getSeoPage(path)).toMatchObject({ found: true, movedTo: "" });
  });
});
