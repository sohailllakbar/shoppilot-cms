import { describe, expect, it } from "vitest";
import { changeSeveralProductsSchema, deleteSeveralProductsSchema, updateProductSchema } from "./product.validation.js";

const id = "6a5000000000000000000001";
const problem = (body: unknown) => changeSeveralProductsSchema.safeParse({ body }).error?.issues[0]?.message;

describe("one change for many products", () => {
  it("takes each kind of change", () => {
    for (const change of [{ isActive: false }, { isFeatured: true }, { category: id }, { pricePercent: 10 }, { pricePercent: -20 }]) expect(problem({ ids: [id], change })).toBeUndefined();
  });

  it("refuses what makes no sense, in plain words", () => {
    expect(problem({ ids: [], change: { isActive: true } })).toBe("Please choose at least one product");
    expect(problem({ ids: [id], change: {} })).toBe("Please change one thing at a time");
    expect(problem({ ids: [id], change: { isActive: true, pricePercent: 5 } })).toBe("Please change one thing at a time");
    expect(problem({ ids: [id], change: { pricePercent: 0 } })).toBe("Please write how many percent");
    expect(problem({ ids: [id], change: { pricePercent: -95 } })).toBe("Prices can go down by 90% at most");
    // Names, stock or the owner of a product cannot be slipped in.
    expect(changeSeveralProductsSchema.safeParse({ body: { ids: [id], change: { storeId: id } } }).success).toBe(false);
    expect(deleteSeveralProductsSchema.safeParse({ body: { ids: Array(201).fill(id) } }).success).toBe(false);
  });
});

describe("a new price", () => {
  it("cannot be lower than the sale price that is saved with it", () => {
    const save = (body: object) => updateProductSchema.safeParse({ params: { id }, body });
    expect(save({ price: 100, discountPrice: 150 }).error?.issues[0]?.message).toBe("The sale price must be lower than the normal price");
    expect([save({ price: 100, discountPrice: 80 }).success, save({ price: 100, discountPrice: null }).success, save({ price: 100 }).success]).toEqual([true, true, true]);
  });
});
