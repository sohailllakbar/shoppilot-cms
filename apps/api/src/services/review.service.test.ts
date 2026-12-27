import { beforeEach, describe, expect, it, vi } from "vitest";

const select = vi.fn();
const chain = () => {
  const query = {
    select: (fields: string) => { select(fields); return query; },
    populate: () => query,
    sort: () => query,
    skip: () => query,
    limit: () => Promise.resolve([])
  };
  return query;
};
const reviews = { find: vi.fn(), create: vi.fn() };

vi.mock("../models/review.model.js", () => ({ ReviewModel: reviews }));
vi.mock("../models/product.model.js", () => ({ ProductModel: { exists: () => Promise.resolve(true) } }));
vi.mock("./notification.service.js", () => ({ createSystemNotification: vi.fn() }));
vi.mock("../utils/logger.js", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const { createReview, listPublicTestimonials, listReviewsByProduct } = await import("./review.service.js");

beforeEach(() => {
  vi.clearAllMocks();
  // The rating summary only calls select(), so it resolves from there.
  reviews.find.mockImplementation((filter: { status: string }) => ({ ...chain(), filter, select: (fields: string) => (fields === "rating" ? Promise.resolve([]) : (select(fields), chain())) }));
  reviews.create.mockResolvedValue({ id: "r1" });
});

describe("public review data", () => {
  it("lists only approved reviews, without reviewer emails", async () => {
    await listReviewsByProduct("p1", { page: 1, limit: 10 });
    expect(reviews.find.mock.calls.every(([filter]) => (filter as { status: string }).status === "approved")).toBe(true);
    expect(select).toHaveBeenCalledWith(expect.stringContaining("-customerEmail"));
  });

  it("leaves emails out of testimonials", async () => {
    await listPublicTestimonials({ limit: 6 });
    expect(select).toHaveBeenCalledWith(expect.stringContaining("-customerEmail"));
  });

  it("shows the newest good reviews while the owner has not chosen any", async () => {
    await listPublicTestimonials({ limit: 6 });
    expect(reviews.find.mock.calls.map(([filter]) => filter)).toEqual([
      { status: "approved", isFeatured: true },
      { status: "approved", rating: { $gte: 4 }, comment: { $nin: ["", null] } }
    ]);
  });

  it("ignores a shopper's attempt to approve or feature their own review", async () => {
    await createReview({ product: "p1", customerName: "A", customerEmail: "a@example.com", rating: 5, title: "", comment: "Good", images: [], status: "approved", isFeatured: true });
    expect(reviews.create).toHaveBeenCalledWith(expect.objectContaining({ status: "pending", isFeatured: false }));
  });
});
