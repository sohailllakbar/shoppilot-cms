import { describe, expect, it } from "vitest";
import { savingsText, saleEndText } from "../../../../packages/shared/src";
import { withOwnPrices, formFromProduct, changesPayload } from "../../../admin/app/products/productData";
import { productsToCsv } from "../../../admin/app/products/spreadsheet/productFile";
import type { Product } from "../../../admin/app/products/types";

describe("the last day of a sale, for shoppers", () => {
  // Midnight at the end of 31 December in Pakistan.
  const end = "2026-12-31T18:59:59.999Z";
  const at = (now: string, zone = "Asia/Karachi") => saleEndText(end, zone, new Date(now));

  it("counts days on the calendar of the store", () => {
    expect(at("2026-12-26T10:00:00Z")).toBe("Sale ends on Thursday, 31 December");
    expect(at("2026-12-30T18:00:00Z")).toBe("Sale ends tomorrow");
    // One minute past midnight in Pakistan, still the 30th in London.
    expect(at("2026-12-30T19:01:00Z")).toBe("Sale ends today");
    expect(at("2026-12-31T18:59:00Z")).toBe("Sale ends today");
  });

  it("says nothing when it is over or has no last day", () => {
    expect(at("2026-12-31T19:00:00Z")).toBe("");
    expect(saleEndText(null)).toBe("");
    expect(saleEndText("nonsense")).toBe("");
    expect(at("2026-12-31T10:00:00Z", "Not/AZone")).toBe("Sale ends today");
  });

  it("names the percent only when it is really cheaper", () => {
    expect([savingsText(2000, 1600), savingsText(2000), savingsText(2000, null), savingsText(2000, 2000), savingsText(0, 0)]).toEqual(["20% off", "", "", "", ""]);
  });
});

describe("editing a product during a sale", () => {
  const product = {
    _id: "1", name: "Dress", slug: "dress", description: "", shortDescription: "", category: "c1", price: 2000, discountPrice: 1600, images: [], sizes: ["S", "L"], colors: [],
    sale: { name: "Eid", percent: 20, discountPrice: 1900, variants: [{ id: "l", discountPrice: 2400 }] },
    options: [{ id: "size", name: "Size", key: "size", type: "button", required: true, showOnStorefront: true, order: 0, source: "custom", choices: ["S", "L"].map((label, order) => ({ id: label.toLowerCase(), label, value: label.toLowerCase(), order, enabled: true })) }],
    variants: ["S", "L"].map((label) => ({ id: label.toLowerCase(), title: label, optionSignature: `size:${label.toLowerCase()}`, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: label.toLowerCase(), valueLabel: label }], sku: label, price: label === "L" ? 2500 : null, discountPrice: label === "L" ? 2000 : null, stock: 2, image: "", enabled: true })),
    stock: 4, sku: "DRESS", tags: [], isFeatured: false, isActive: true, saleLabel: "", metaTitle: "", metaDescription: "", createdAt: "", updatedAt: ""
  } as unknown as Product;

  it("shows and saves the owner's prices, never the sale's", () => {
    const form = formFromProduct(product);
    expect(form.discountPrice).toBe("1900");
    expect(form.variants.map((variant) => variant.discountPrice)).toEqual([null, 2400]);

    const saved = changesPayload({ ...form, description: "New" }, product);
    expect(saved).toMatchObject({ description: "New", discountPrice: 1900 });
    expect(saved.variants).toBeUndefined();
  });

  it("writes the owner's prices to the spreadsheet", () => {
    expect(productsToCsv([withOwnPrices(product)], [])).toContain("Dress,,2000,1900,");
    const without = { ...product, sale: null };
    expect(withOwnPrices(without)).toBe(without);
  });
});
