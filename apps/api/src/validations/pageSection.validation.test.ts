import { describe, expect, it } from "vitest";
import { reorderPageSectionsSchema, updatePageSectionSchema } from "./pageSection.validation.js";

const first = "6b2df89ba3f7572af776f701";
const second = "6b2df89ba3f7572af776f702";
const read = (body: unknown) => reorderPageSectionsSchema.safeParse({ body });

describe("putting the home page in order", () => {
  it("takes the sections in the order they should show", () => {
    expect(read({ pageKey: "Home", ids: [second, first] }).data?.body).toEqual({ pageKey: "home", ids: [second, first] });
  });

  it.each([
    ["an empty list", { pageKey: "home", ids: [] }],
    ["the same section twice", { pageKey: "home", ids: [first, first] }],
    ["something that is not an id", { pageKey: "home", ids: ["reorder"] }],
    ["no page", { ids: [first] }]
  ])("refuses %s", (_name, body) => {
    expect(read(body).success).toBe(false);
  });

  it("leaves a section where it is when a builder saves only its words", () => {
    const saved = updatePageSectionSchema.parse({ params: { id: first }, body: { title: "New Arrivals" } });
    expect(saved.body).toEqual({ title: "New Arrivals" });
  });
});
