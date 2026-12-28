import { expect, it } from "vitest";
import { firstPageAt } from "../../../storefront/src/lib/firstAnswers";
import { answersOf, type TriedDesign } from "../../../storefront/src/lib/triedDesign";

/** A design is shown by answering the questions of the home page. A question with another address would show the shop as it is now. */
it("answers what the home page really asks for", () => {
  const dress = { storeType: "home", storeLook: "warm", primaryColor: "#111111", secondaryColor: "#222222" };
  const tried = { dress, hero: {}, sections: [{ type: "story" }], menu: [{ location: "footer", label: "About us", linkType: "page", linkValue: "about-us" }], questions: [], shop: { products: [], categories: [], collections: [] } } as unknown as TriedDesign;
  const answers = answersOf(tried, { storeName: "Amber", storeLook: "clean" });
  // The home page asks for the questions later, once it knows that it has a part for them.
  const asked = [...firstPageAt("/")!.asks, "/api/faqs/active?limit=100"];
  expect(Object.keys(answers).filter((address) => !asked.includes(address))).toEqual([]);
  expect(asked.filter((address) => !(address in answers))).toEqual(["/api/cms/announcement-bar", "/api/reviews/testimonials?limit=6"]);
  expect(answers["/api/settings"]).toEqual({ settings: { storeName: "Amber", ...dress } });
  expect(answers["/api/navigation/active?location=footer"]).toMatchObject({ navigationItems: [{ label: "About us", parentId: null }] });
});
