import { beforeEach, describe, expect, it, vi } from "vitest";
import { personalTextId } from "../utils/personal-text.js";

const state = vi.hoisted(() => ({ cart: null as null | Record<string, unknown>, product: null as null | Record<string, unknown> }));

vi.mock("../models/cart.model.js", () => ({
  CartModel: {
    findOne: async () => state.cart,
    create: async (cart: Record<string, unknown>) => (state.cart = { ...cart, items: [], save: async () => undefined })
  }
}));
vi.mock("../models/product.model.js", () => ({ ProductModel: { findById: async () => state.product } }));

const { addProductToCart, updateCartItemQuantity } = await import("./cart.service.js");

const id = "64b000000000000000000001";
const size = (valueId: string) => ({ optionId: "size", optionLabel: "Ring size", valueId, valueLabel: valueId });
const words = (text: string) => ({ optionId: personalTextId, optionLabel: "Engraving", valueId: "x", valueLabel: text });
const variant = (valueId: string, stock: number) => ({ id: `ring-${valueId}`, title: valueId, optionSignature: `size:${valueId}`, optionValues: [size(valueId)], stock, enabled: true });
const lines = () => (state.cart?.items as Array<{ quantity: number; optionSignature: string; variantId: string; selectedOptions: Array<{ valueLabel: string }> }>).map((item) => [item.quantity, item.variantId, ...item.selectedOptions.map((option) => option.valueLabel)]);
const put = (quantity: number, ...selectedOptions: Array<ReturnType<typeof size>>) => addProductToCart("shopper", { product: id, quantity, selectedOptions, selectedVariantId: "" });

describe("a bag with engraved rings", () => {
  beforeEach(() => {
    state.cart = null;
    state.product = {
      _id: { toString: () => id },
      name: "Silver ring",
      isActive: true,
      price: 1000,
      discountPrice: null,
      images: [],
      sku: "RING",
      stock: 5,
      options: [{ id: "size", name: "Ring size", required: true, choices: [{ id: "7" }, { id: "8" }] }],
      variants: [variant("7", 3), variant("8", 2)],
      personalText: { label: "Engraving", hint: "", maxLength: 12, isRequired: false }
    };
  });

  it("makes one line for each name, and one for the same name again", async () => {
    await put(1, size("7"), words("Ali"));
    await put(1, size("7"), words("Sana"));
    await put(1, size("7"), words("Ali"));
    expect(lines()).toEqual([[2, "ring-7", "7", "Ali"], [1, "ring-7", "7", "Sana"]]);
    expect(state.cart).toMatchObject({ totalItems: 3, subtotal: 3000 });
  });

  it("counts all lines of one size against the same pile", async () => {
    await put(2, size("7"), words("Ali"));
    await expect(put(2, size("7"), words("Sana"))).rejects.toThrow("Only 3 left of Silver ring");
    await put(1, size("7"), words("Sana"));
    // Another size has its own pile.
    await put(2, size("8"));
    const [ali, sana] = state.cart!.items as Array<{ optionSignature: string }>;
    await expect(updateCartItemQuantity("shopper", id, { quantity: 2, optionSignature: sana!.optionSignature })).rejects.toThrow("Only 3 left of Silver ring");
    await updateCartItemQuantity("shopper", id, { quantity: 1, optionSignature: ali!.optionSignature });
    await updateCartItemQuantity("shopper", id, { quantity: 2, optionSignature: sana!.optionSignature });
    expect(lines().map(([quantity]) => quantity)).toEqual([1, 2, 2]);
  });

  it("leaves no empty bag behind when a needed text is missing", async () => {
    (state.product!.personalText as { isRequired: boolean }).isRequired = true;
    await expect(put(1, size("7"))).rejects.toThrow("Please write the text for Silver ring: Engraving");
    expect(state.cart).toBeNull();
  });
});
