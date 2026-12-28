import { describe, expect, it } from "vitest";
import { readProductRow } from "../../../../packages/shared/src";

describe("a row of products", () => {
  it("does what the owner chose", () => {
    expect(readProductRow({ layout: "grid", settings: { rowLayout: "grid", cardDensity: "editorial", showCardText: false } })).toEqual({ layout: "grid", showCardText: false });
    expect(readProductRow({ layout: "carousel", settings: { rowLayout: "carousel", cardDensity: "compact", showCardText: true } })).toEqual({ layout: "carousel", showCardText: true });
  });

  it("does not put the text under the title on the cards", () => {
    expect(readProductRow({ layout: "grid", settings: { showDescription: true, showCardText: false } }).showCardText).toBe(false);
  });

  it("keeps the look of a row that was saved long ago", () => {
    expect(readProductRow({ layout: "grid", settings: { rowLayout: "grid", cardDensity: "editorial", animateCards: true } }).layout).toBe("carousel");
    expect(readProductRow({ layout: "grid", settings: { rowLayout: "grid", cardDensity: "editorial", animateCards: false } }).layout).toBe("grid");
    expect(readProductRow({ layout: "grid", settings: { rowLayout: "grid", cardDensity: "standard" } }).layout).toBe("grid");
    expect(readProductRow({ layout: "grid", settings: { showDescription: true } })).toEqual({ layout: "carousel", showCardText: true });
    expect(readProductRow({}).layout).toBe("carousel");
  });
});
