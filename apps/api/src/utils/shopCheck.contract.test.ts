import { describe, expect, it } from "vitest";
import { defaultHero } from "../services/heroSection.service.js";
import { barMessages } from "../scripts/demoShop.js";
import { designFor, type OwnShop } from "../shopKits/forShop.js";
import { shopKits } from "../shopKits/index.js";
import { slugify } from "../shopKits/parts.js";
import { collectLinks, findDoubleRow, findForgotten, forgottenSentence, linksInText } from "./shopCheck.js";

const kits = Object.values(shopKits);

describe.each(kits.map((kit) => [kit.type, kit] as const))("a good shop for %s", (_type, kit) => {
  const shop: OwnShop = { categories: kit.categories.map(({ name }) => ({ name, slug: slugify(name) })), collections: kit.collections.map(({ slug }) => slug), pages: [], hasQuestions: false, hasSale: true };
  const design = designFor(kit, shop);
  const known = new Set([
    ...["/", "/products", "/categories", "/collections", "/delivery", "/contact", "/faqs", "/reviews", "/journal", "/finder", "/sets", "/search", "/account", "/wishlist", "/track-order"],
    ...shop.categories.map(({ slug }) => `/categories/${slug}`),
    ...[...shop.collections, kit.demo.sale.collection.slug].map((slug) => `/collections/${slug}`),
    ...design.pages.map(({ slug }) => `/pages/${slug}`)
  ]);

  it("hears nothing", () => {
    expect(findDoubleRow(design.sections)).toBeNull();
    expect([design.hero, design.sections, barMessages(kit)].map(findForgotten)).toEqual(["", "", ""]);
    const words = [...kit.products.flatMap((product) => Object.values(product)), ...design.pages.flatMap((page) => Object.values(page)), ...kit.faqs.flat(), ...kit.demo.faqs.flat(), ...kit.demo.reviews.flat(), kit.tagline, kit.description];
    expect(words.filter((word): word is string => typeof word === "string").map(forgottenSentence).filter(Boolean)).toEqual([]);
    const links = [...collectLinks(design.hero), ...collectLinks(design.sections), ...collectLinks(barMessages(kit)), ...design.pages.flatMap(({ content }) => linksInText(content))];
    expect(links.length).toBeGreaterThan(4);
    expect(links.filter(({ path }) => !known.has(path))).toEqual([]);
  });
});

describe("words that somebody forgot to replace", () => {
  it("are found, and the sentence is named", () => {
    expect(forgottenSentence("Soft shoes. Shown in a clean, high-converting layout. Buy now.")).toBe("Shown in a clean, high-converting layout.");
    expect(forgottenSentence("<p>Lorem ipsum dolor sit amet</p>")).toBe("Lorem ipsum dolor sit amet");
    for (const text of ["QA Product 1781927206", "Updated FAQ question", "Your headline here", "This is sample text", "Local test review, safe to delete.", "Untitled page", "Our testimonials section"]) expect(forgottenSentence(text), text).toBe(text);
    expect(forgottenSentence(`Lorem ipsum ${"word ".repeat(40)}`)).toMatch(/^Lorem ipsum .{50,80}…$/);
  });

  it("leaves honest words alone", () => {
    for (const text of ["Do a patch test first", "Tested by skin doctors", "Add your text for the engraving", "A sample of 2 ml comes with it", "Free samples", "Test kit for water", "Your name here, engraved by hand", "Hero jacket", "An example of our work", "The newest section of the shop", "Dummies for babies", "Contest page"]) expect(forgottenSentence(text), text).toBe("");
  });

  it("does not look at what no shopper sees", () => {
    expect(findForgotten({ sectionName: "Hero section", internalName: "Dummy text", title: "Good bags" })).toBe("");
    expect(findForgotten([{ isActive: false, title: "Lorem ipsum" }, { buttons: { primary: { visibility: { enabled: false }, label: "Dummy text" } } }])).toBe("");
    expect(findForgotten([{ settings: { items: [{ title: "Good" }, { title: "Lorem ipsum" }] } }])).toBe("Lorem ipsum");
    expect(findForgotten({ image: "https://example.com/dummy text.jpg" })).toBe("");
  });

  it("does not mind the words of a new shop", () => {
    expect(findForgotten(defaultHero("home"))).toBe("");
  });
});

describe("a row that stands twice", () => {
  const row = { type: "product_grid", title: "New Arrivals", dataSource: "latest_products", linkedProducts: [], settings: {} };

  it("is the same words with the same products, also in another size", () => {
    expect(findDoubleRow([row, { ...row, title: " new arrivals ", settings: { columns: 5 } }, row])).toEqual({ title: "New Arrivals", times: 3 });
    expect(findDoubleRow([{ type: "newsletter", title: "Write to us" }, { type: "newsletter", title: "Write to us" }])).toEqual({ title: "Write to us", times: 2 });
  });

  it("is not two rows with other products, other words or another picture", () => {
    expect(findDoubleRow([row, { ...row, title: "Best sellers" }])).toBeNull();
    expect(findDoubleRow([row, { ...row, dataSource: "category_products", linkedCategory: "a" }, { ...row, dataSource: "category_products", linkedCategory: "b" }])).toBeNull();
    expect(findDoubleRow([{ type: "brand_story", title: "", image: "/a.jpg" }, { type: "brand_story", title: "", image: "/b.jpg" }])).toBeNull();
  });
});

describe("the links of a page", () => {
  it("are found with the words on them", () => {
    expect(collectLinks({ title: "Eid", primaryButtonText: "Shop Eid", primaryButtonLink: "/collections/eid?sort=newest#top", showPrimaryButton: true })).toEqual([{ name: "Shop Eid", path: "/collections/eid" }]);
    expect(collectLinks({ buttons: { primary: { label: "Bags", link: { type: "category", value: "bags", label: "" } } } })).toEqual([{ name: "Bags", path: "/categories/bags" }]);
    expect(collectLinks([{ text: "Sale", href: "/sale/" }])).toEqual([{ name: "Sale", path: "/sale" }]);
    expect(linksInText('<p>See <a class="x" href="/pages/care"><b>our care page</b></a> or <a href="https://example.com">this</a></p>')).toEqual([{ name: "our care page", path: "/pages/care" }]);
    expect(linksInText("Have a look at [our lawn suits](/categories/lawn), ![a photo](/a.jpg) or [this](https://example.com).")).toEqual([{ name: "our lawn suits", path: "/categories/lawn" }]);
  });

  it("are not looked for behind buttons nobody sees, on other websites or in pictures", () => {
    expect(collectLinks({ primaryButtonText: "", primaryButtonLink: "/gone" })).toEqual([]);
    expect(collectLinks({ title: "x", showSecondaryButton: false, secondaryButtonText: "View Collection", secondaryButtonLink: "/gone" })).toEqual([]);
    expect(collectLinks({ buttons: { primary: { label: "A", link: { type: "page", value: "gone" } }, secondary: { label: "B", link: { type: "page", value: "gone" } } }, responsive: { base: { showPrimaryButton: false, showSecondaryButton: false } } })).toEqual([]);
    expect(collectLinks([{ text: "Our photos", href: "https://example.com/a" }, { text: "Elsewhere", href: "//example.com" }, { isActive: false, text: "Old", href: "/gone" }])).toEqual([]);
    expect(collectLinks({ title: "x", image: "/uploads/a.jpg" })).toEqual([]);
  });
});
