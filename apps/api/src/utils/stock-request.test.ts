import { describe, expect, it } from "vitest";
import { createStockRequestSchema } from "../validations/stockRequest.validation.js";
import { describeChoice, groupStockRequests, phoneKey, piecesFor, type StockedProduct } from "./stock-request.js";

const simple: StockedProduct = { _id: "p1", name: "Dress", slug: "dress", stock: 0, sizes: ["S", "M"], colors: ["Black"], isActive: true, images: ["a.jpg"] };
const variant = (id: string, stock: number, enabled = true) => ({ id, stock, enabled, optionValues: [{ valueLabel: id }, { valueLabel: "Black" }] });
// The product's own number is old: with variants only theirs count.
const matrix: StockedProduct = { _id: "p2", name: "Kurta", slug: "kurta", stock: 9, isActive: true, variants: [variant("S", 0), variant("M", 3), variant("L", 5, false)] };
const row = (id: string, product: string, variantId = "", choice = "") => ({ _id: id, product, productName: "Old name", variantId, choice, name: "", phone: "0300", createdAt: new Date(0) });

describe("stock requests", () => {
  it("counts what can really be bought", () => {
    expect([piecesFor(simple), piecesFor({ ...simple, stock: 4 }), piecesFor(matrix), piecesFor(matrix, "S"), piecesFor(matrix, "M"), piecesFor(matrix, "L"), piecesFor(matrix, "gone")]).toEqual([0, 4, 3, 0, 3, 0, 0]);
  });

  it("stores only names the product really has", () => {
    expect(describeChoice(simple, "", ["M", "Black"])).toBe("M, Black");
    expect(describeChoice(simple, "", [])).toBe("");
    expect(describeChoice(simple, "", ["<b>free</b>"])).toBeNull();
    expect(describeChoice(matrix, "S", ["ignored"])).toBe("S, Black");
    expect(describeChoice(matrix, "L", [])).toBeNull();
  });

  it("puts what is back first, then what most people want", () => {
    const groups = groupStockRequests([row("1", "p1", "", "S"), row("2", "p1", "", "M"), row("3", "p1", "", "M"), row("4", "p2", "M", "M, Black"), row("5", "gone")], [simple, matrix]);
    expect(groups.map((group) => [group.productName, group.choice, group.state, group.people.length])).toEqual([["Kurta", "M, Black", "ready", 1], ["Dress", "M", "soldOut", 2], ["Dress", "S", "soldOut", 1], ["Old name", "", "deleted", 1]]);
    expect(groupStockRequests([row("1", "p2")], [{ ...matrix, isActive: false }])[0]?.state).toBe("hidden");
  });

  it("knows one person by their number, however it is written", () => {
    expect(new Set(["0300 1234567", "+92 300 1234567", "0092-300-1234567"].map(phoneKey)).size).toBe(1);
    const accepts = (phone: string) => createStockRequestSchema.safeParse({ body: { product: "a".repeat(24), phone } }).success;
    expect([accepts("0300 1234567"), accepts("+92 (300) 123-4567"), accepts("12345"), accepts("call me 0300 1234567"), accepts("")]).toEqual([true, true, false, false, false]);
  });
});
