import { describe, expect, it } from "vitest";
import { emptyForm, formOf, payloadOf, problemOf, setPrices, usualName, type OfferFormData } from "../../../admin/app/offers/offerData";
import type { Offer, OfferKind } from "../../../admin/app/offers/types";
import { createOfferSchema, updateOfferSchema } from "../validations/offer.validation.js";

const id = (number: number) => String(number).padStart(24, "0");
const product = (number: number, lowest: number) => ({ _id: id(number), name: `Product ${number}`, images: [], isActive: true, lowest });
const money = (value: number) => `Rs ${value.toLocaleString("en")}`;
const filled: Record<OfferKind, Partial<OfferFormData>> = {
  set: { name: "The look", products: [product(1, 3000), product(2, 1000)], way: "money", money: "3,500" },
  more: { buy: "2", free: "1", percent: "50", scope: "category", category: id(9), products: [product(1, 1)] },
  gift: { products: [product(3, 300)], money: "5000" },
  first: { percent: "15" }
};
const form = (kind: OfferKind, change: Partial<OfferFormData> = {}): OfferFormData => ({ ...emptyForm(kind), ...filled[kind], ...change });

describe("the offer form of the admin", () => {
  it.each(["set", "more", "gift", "first"] as const)("sends a %s that the API accepts, and reads it back the same", (kind) => {
    const filledIn = form(kind);
    expect(problemOf(filledIn)).toBe("");
    const payload = payloadOf(filledIn, filledIn.name || usualName(filledIn, money));
    const { body } = createOfferSchema.parse({ body: payload });
    expect(body).toMatchObject(payload);
    // A change sends the same fields; the kind stays what it was.
    expect(updateOfferSchema.safeParse({ params: { id: id(5) }, body: payload }).success).toBe(true);

    const saved = { ...body, _id: id(5), products: filledIn.products, missing: 0, categoryName: "Bags", status: "running", startDate: null, endDate: null } as unknown as Offer;
    expect(payloadOf(formOf(saved), body.name)).toEqual({ ...payload, ...(kind === "more" ? { products: [] } : {}) });
  });

  it("writes the words itself when the owner writes none", () => {
    expect(usualName(form("more", { percent: "100" }), money)).toBe("Buy 2, get 1 free");
    expect(usualName(form("more"), money)).toBe("Buy 2, get 1 at half price");
    expect(usualName(form("more", { buy: "3", free: "2", percent: "25" }), money)).toBe("Buy 3, get 2 for 25% less");
    expect(usualName(form("gift"), money)).toBe("Free Product 3 from Rs 5,000");
    expect(usualName(form("first"), money)).toBe("15% off your first order");
    expect(usualName(form("first", { way: "money", money: "500" }), money)).toBe("Rs 500 off your first order");
    expect(usualName(form("gift", { products: [{ ...product(3, 1), name: "A very long name ".repeat(9) }] }), money).length).toBeLessThanOrEqual(60);
  });

  it("says what is missing before anything is sent", () => {
    for (const kind of ["set", "more", "gift"] as const) expect(problemOf({ ...emptyForm(kind), ...(kind === "more" ? { scope: "products" } : {}) })).not.toBe("");
    expect(problemOf(form("set", { money: "4000" }))).toContain("lower price");
    expect(problemOf(form("set", { way: "percent", percent: "95" }))).toContain("from 1 to 90");
    expect(problemOf(form("more", { buy: "0" }))).toContain("from 1 to 20");
    expect(problemOf(form("first", { way: "money", money: "" }))).toContain("how much comes off");
    expect(problemOf(form("first", { startDate: "2027-01-05", endDate: "2027-01-01" }))).toContain("last day");
  });

  it("shows what a set saves", () => {
    expect(setPrices(form("set"))).toEqual({ apart: 4000, saving: 500 });
    expect(setPrices(form("set", { way: "percent", percent: "10" }))).toEqual({ apart: 4000, saving: 400 });
    expect(setPrices(form("set", { money: "" }))).toEqual({ apart: 4000, saving: 0 });
  });
});
