import { describe, expect, it } from "vitest";
import { makeDrawnPages, markOf, withoutTrackers } from "../../../storefront/server/drawnPages";

describe("pages that the store's web server keeps for a moment", () => {
  const draw = () => {
    let drawings = 0;
    return { page: async () => `drawing ${(drawings += 1)}`, count: () => drawings };
  };

  it("draws one page for a whole crowd", async () => {
    const pages = makeDrawnPages<string>();
    const { page, count } = draw();
    const seen = await Promise.all(Array.from({ length: 50 }, () => pages("/products/kurta", "same", page)));
    expect([new Set(seen).size, count()]).toEqual([1, 1]);
  });

  it("draws it again as soon as one letter of its answers is different", async () => {
    const pages = makeDrawnPages<string>();
    const { page } = draw();
    const answer = (price: number) => markOf(JSON.stringify({ name: "Kurta", price }));
    expect(await pages("/products/kurta", answer(2500), page)).toBe("drawing 1");
    expect(await pages("/products/kurta", answer(2400), page)).toBe("drawing 2");
    expect(await pages("/products/kurta", answer(2400), page)).toBe("drawing 2");
    expect(await pages("/products/scarf", answer(2400), page)).toBe("drawing 3");
  });

  it("draws it again after half a minute, because a page also says what time it is", async () => {
    let now = 0;
    const pages = makeDrawnPages<string>(() => now);
    const { page } = draw();
    await pages("/", "same", page);
    now = 29_000;
    expect(await pages("/", "same", page)).toBe("drawing 1");
    now = 31_000;
    expect(await pages("/", "same", page)).toBe("drawing 2");
  });

  it("forgets the oldest when there are many, and one that could not be drawn", async () => {
    const pages = makeDrawnPages<string>();
    const { page } = draw();
    await pages("/first", "same", page);
    for (let index = 0; index < 150; index += 1) await pages(`/${index}`, "same", page);
    expect(await pages("/first", "same", page)).toBe("drawing 152");
    await expect(pages("/broken", "same", () => Promise.reject(new Error("no")))).rejects.toThrow("no");
    expect(await pages("/broken", "same", page)).toBe("drawing 153");
  });

  it("gives everybody who comes from an advert the same page, and keeps what changes a page", () => {
    expect(withoutTrackers("/products/kurta?utm_source=instagram&utm_campaign=eid&fbclid=IwAR0x")).toBe("/products/kurta");
    expect(withoutTrackers("/products?color=red&gclid=abc&page=2")).toBe("/products?color=red&page=2");
    expect(withoutTrackers("/products/kurta?variant=m")).toBe("/products/kurta?variant=m");
    expect(withoutTrackers("/")).toBe("/");
    expect(withoutTrackers("/search?q=clid&utm=1")).toBe("/search?q=clid&utm=1");
  });
});
