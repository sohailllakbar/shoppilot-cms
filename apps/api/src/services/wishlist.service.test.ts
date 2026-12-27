import { beforeEach, describe, expect, it, vi } from "vitest";

const products = { find: vi.fn(), exists: vi.fn() };
const wishlist = { find: vi.fn(), create: vi.fn(), exists: vi.fn() };
vi.mock("../models/product.model.js", () => ({ ProductModel: products }));
vi.mock("../models/wishlist.model.js", () => ({ WishlistModel: wishlist }));

const { getWishlist, mergeIntoWishlist } = await import("./wishlist.service.js");
const { listProductsSchema } = await import("../validators/product.validation.js");

const [a, b, c] = ["a", "b", "c"].map((letter) => letter.repeat(24)) as [string, string, string];
let populate: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  populate = vi.fn(() => ({ sort: async () => [{ product: { _id: a } }, { product: null }] }));
  products.find.mockReturnValue({ select: () => ({ lean: async () => [{ _id: a }, { _id: b }] }) });
  wishlist.find.mockImplementation((filter: { product?: unknown }) => (filter.product ? { select: () => ({ lean: async () => [{ product: a }] }) } : { populate }));
  wishlist.create.mockResolvedValue({});
});

describe("the wishlist", () => {
  it("shows and counts only what can still be opened", async () => {
    await expect(getWishlist("u1")).resolves.toEqual({ wishlist: [{ product: { _id: a } }], total: 1 });
    expect(populate).toHaveBeenCalledWith(expect.objectContaining({ match: { isActive: true } }));
  });

  it("joins a guest's list once: nothing twice, nothing that is gone", async () => {
    await mergeIntoWishlist("u1", [b, a, c, b]);
    expect(wishlist.create.mock.calls).toEqual([[{ product: b, user: "u1" }]]);
  });

  it("is not stopped by another tab that saved the same product, but by a real problem", async () => {
    wishlist.create.mockRejectedValueOnce({ code: 11000 });
    await expect(mergeIntoWishlist("u1", [b])).resolves.toMatchObject({ total: 1 });
    wishlist.create.mockRejectedValueOnce(new Error("no connection"));
    await expect(mergeIntoWishlist("u1", [b])).rejects.toThrow("no connection");
  });
});

describe("several products at once", () => {
  const read = (ids: string) => listProductsSchema.safeParse({ query: { ids } }).success;

  it("takes a short list of ids and nothing else", () => {
    expect(read(a)).toBe(true);
    expect(read(`${a},${b}`)).toBe(true);
    expect(read("$ne")).toBe(false);
    expect(read(`${a},`)).toBe(false);
    expect(read(Array(101).fill(a).join(","))).toBe(false);
  });
});
