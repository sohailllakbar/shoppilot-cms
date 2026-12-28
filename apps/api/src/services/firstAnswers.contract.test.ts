import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { drawPage, fillPage, loadPages, translateAnswers, translateSeo } from "../../../storefront/server/draw";
import { firstPageAt } from "../../../storefront/src/lib/firstAnswers";
import { loadWords, readPageLanguage } from "../../../storefront/src/lib/language";
import { categoryDetailLoader } from "../../../storefront/src/pages/categories/detailLoader";
import { collectionDetailLoader } from "../../../storefront/src/pages/collections/loader";
import { deliveryLoader } from "../../../storefront/src/pages/delivery/loader";
import { finderLoader } from "../../../storefront/src/pages/finder/loader";
import { cmsPageLoader } from "../../../storefront/src/pages/cms/loader";
import { homeLoader } from "../../../storefront/src/pages/home/loader";
import { articleLoader, journalLoader } from "../../../storefront/src/pages/journal/loader";
import { productDetailLoader } from "../../../storefront/src/pages/products/detailLoader";
import { productsLoader } from "../../../storefront/src/pages/products/loader";
import { setsLoader } from "../../../storefront/src/pages/sets/loader";

const product = { _id: "p1", name: "Lawn suit", slug: "lawn-suit", price: 4500, stock: 5, images: [], category: { _id: "c1", name: "Lawn", slug: "lawn" } };
const article = { _id: "a1", title: "How to wash lawn", slug: "how-to-wash-lawn", excerpt: "Keep it soft.", topic: "Care", author: "Sana", minutes: 4, publishedAt: "2026-12-27T19:00:00.000Z" };
const pagination = { page: 1, limit: 12, total: 1, totalPages: 1 };

/** What the API would say. Settings differ per store, so a mix-up shows. */
const answerTo = (path: string, settings: Record<string, unknown> = {}): unknown => {
  if (path === "/api/settings") return { settings: { storeName: "Test store", currencySymbol: "Rs", ...settings } };
  if (path.startsWith("/api/navigation")) return { navigationItems: [] };
  if (path === "/api/cms/announcement-bar") return { settings: null, items: [] };
  if (path.startsWith("/api/products/slug/")) return { product };
  if (path.startsWith("/api/products/filters")) return { filters: { sizes: [], colors: [], tags: [], attributes: [], price: null } };
  if (path.startsWith("/api/collections/slug/")) return { collection: { _id: "k1", name: "Eid", slug: "eid" }, products: [product], pagination };
  if (path.startsWith("/api/categories")) return { items: [{ _id: "c1", name: "Lawn", slug: "lawn", isActive: true }], pagination };
  if (path.startsWith("/api/products")) return { items: [product], pagination };
  if (path.startsWith("/api/collections")) return { collections: [] };
  if (path.startsWith("/api/page-sections")) return { sections: [], savedTypes: [] };
  if (path.endsWith("/sections/hero")) return { hero: null };
  if (path.startsWith("/api/reviews")) return { reviews: [] };
  if (path.startsWith("/api/articles/slug/")) return { article: { ...article, content: `Cold water.\n\n![A suit in the shade](https://a.test/b.jpg)\n\nSee [our suits](/categories/lawn).`, products: [product] }, more: [{ ...article, _id: "a2", title: "Silk or satin", slug: "silk-or-satin" }] };
  if (path.startsWith("/api/articles")) return { articles: [article], topics: ["Care", "Style"], pagination };
  if (path.startsWith("/api/pages/slug/")) return { page: { _id: "g1", title: "Our story", slug: "our-story", status: "published", excerpt: "", content: "## Since 1998\n\n- By hand" } };
  if (path.startsWith("/api/shipping")) return { zones: [] };
  if (path === "/api/offers/sets") return { sets: [{ _id: "s1", name: "Summer look", percent: 10, price: null, products: [product, { ...product, _id: "p2", name: "Scarf", slug: "scarf", price: 500 }] }] };
  if (path === "/api/finder") return { finder: { title: "Find your fabric", text: "", result: "products", questions: [{ text: "Which season?", isMany: false, answers: [{ label: "Summer" }, { label: "Winter" }] }] } };
  throw new Error(`Nothing prepared for ${path}`);
};

const answersFor = (path: string, search = "", settings?: Record<string, unknown>) => {
  const page = firstPageAt(path, search)!;
  const answers = Object.fromEntries(page.asks.map((ask) => [ask, answerTo(ask, settings)]));
  for (const ask of page.then?.(answers) ?? []) answers[ask] = answerTo(ask, settings);
  return answers;
};

afterEach(() => vi.unstubAllGlobals());

const aroundThePage = Object.keys(answersFor("/cart"));

describe("the answers that come with the first page", () => {
  const request = (search = "") => new Request(`https://store.test/${search}`);
  const filters = "?category=c1&size=M&size=L&sort=price_asc&show=48";
  const pages: Array<[string, string, () => Promise<unknown>]> = [
    ["/", "", () => homeLoader()],
    ["/products", "", () => productsLoader({ request: request() })],
    ["/products", filters, () => productsLoader({ request: request(filters) })],
    ["/products", "?show=200", () => productsLoader({ request: request("?show=200") })],
    ["/products", "?sale=true", () => productsLoader({ request: request("?sale=true") })],
    ["/delivery", "", () => deliveryLoader()],
    ["/sets", "", () => setsLoader()],
    ["/finder", "", () => finderLoader()],
    ["/products/lawn-suit", "", () => productDetailLoader({ params: { slug: "lawn-suit" } })],
    ["/categories/lawn", "?color=Red&minPrice=100", () => categoryDetailLoader({ params: { slug: "lawn" }, request: request("?color=Red&minPrice=100") })],
    ["/journal", "", () => journalLoader({ request: request() })],
    ["/journal", "?topic=Care+%26+washing&page=2", () => journalLoader({ request: request("?topic=Care+%26+washing&page=2") })],
    ["/journal/how-to-wash-lawn", "", () => articleLoader({ params: { slug: "how-to-wash-lawn" } })],
    ["/pages/our-story", "", () => cmsPageLoader({ params: { slug: "our-story" } })],
    ["/collections/eid", "?tag=new", () => collectionDetailLoader({ params: { slug: "eid" }, request: request("?tag=new") })]
  ];

  it.each(pages)("%s%s: are exactly what the page itself asks for", async (path, search, load) => {
    const asked = new Set<string>();
    vi.stubGlobal("fetch", async (address: string) => {
      const ask = address.replace(/^https?:\/\/[^/]+/, "");
      asked.add(ask);
      return Response.json({ success: true, data: answerTo(ask) });
    });
    // Answers are shared for half a minute, so each page starts on a clock of its own.
    vi.useFakeTimers({ now: Date.now() + (pages.findIndex((page) => page[2] === load) + 1) * 60_000, toFake: ["Date"] });
    await load();
    vi.useRealTimers();

    const related = "/api/products?page=1&limit=5";
    const expected = Object.keys(answersFor(path, search)).filter((ask) => !aroundThePage.includes(ask) || (ask === "/api/settings" && asked.has(ask)));
    expect([...asked].filter((ask) => !(path === "/products/lawn-suit" && ask.startsWith(related))).sort()).toEqual(expected.sort());
  });

  it.each(["/products/..", "/products/%2e%2e", "/products/a%2Fb", "/products/a%3Fb", "/collections/%", "/products/a/b", "/nothing-here"])("%s: asks nothing", (path) => {
    expect(firstPageAt(path)).toBeNull();
  });
});

describe("the first page as the store's server draws it", () => {
  const draw = (path: string, settings?: Record<string, unknown>) => drawPage(path, { origin: "https://store.test", answers: answersFor(path, "", settings), language: readPageLanguage("/", undefined) });

  // The store's server does this before it opens.
  beforeAll(() => loadPages(), 30_000);

  it("keeps two stores apart that are drawn at the same moment", async () => {
    const [first, second] = await Promise.all([draw("/products", { storeName: "Noor", currencySymbol: "Rs" }), draw("/products", { storeName: "Zara Kids", currencySymbol: "AED" })]);
    expect(first).toContain("Noor");
    expect(first).toContain("Rs 4,500");
    expect(first).not.toMatch(/Zara Kids|AED/);
    expect(second).toContain("Zara Kids");
    expect(second).toContain("AED 4,500");
    expect(second).not.toMatch(/Noor|Rs 4,500/);
  });

  it.each(["/", "/products/lawn-suit", "/categories/lawn", "/collections/eid", "/delivery"])("draws %s", async (path) => {
    expect(await draw(path)).toMatch(/<main[\s\S]*<footer/);
  });

  it("draws an article with its text, photo, links, day and products, and a page of the owner", async () => {
    const html = await draw("/journal/how-to-wash-lawn", { timezone: "Asia/Karachi" });
    // 19:00 in London is already the next day in Karachi.
    expect(html).toMatch(/28 December 2026[\s\S]*4 minutes to read[\s\S]*By Sana[\s\S]*Cold water\.[\s\S]*A suit in the shade[\s\S]*href="\/categories\/lawn"[^>]*>our suits<[\s\S]*Lawn suit[\s\S]*Silk or satin/);
    expect(await draw("/journal")).toMatch(/Style[\s\S]*How to wash lawn[\s\S]*Keep it soft/);
    expect(await draw("/pages/our-story")).toMatch(/<h2[^>]*><span>Since 1998<[\s\S]*<li[^>]*><span>By hand/);
  });

  it("shows the day of an article in the time zone of each shop", async () => {
    const zones = ["Asia/Karachi", "Europe/London", "Asia/Karachi"];
    const pages = await Promise.all(zones.map((timezone) => draw("/journal/how-to-wash-lawn", { timezone })));
    expect(pages.map((html) => /\d+ December 2026/.exec(html!)?.[0])).toEqual(["28 December 2026", "27 December 2026", "28 December 2026"]);
  });

  it("asks for the articles of the home page only when it has a part for them", () => {
    const home = (sections: object[]) => firstPageAt("/")!.then!({ [firstPageAt("/")!.asks.find((ask) => ask.startsWith("/api/page-sections"))!]: { sections } });
    expect(home([{ type: "journal", settings: { most: 4, topic: "Care" } }])).toEqual(["/api/articles?limit=4&topic=Care"]);
    expect(home([{ type: "banner" }])).toEqual([]);
  });

  it("draws the sets with their price, and the first question", async () => {
    expect(await draw("/sets")).toMatch(/Summer look[\s\S]*Save [^R]*Rs 500[\s\S]*Rs 4,500/);
    expect(await draw("/finder")).toMatch(/Find your fabric[\s\S]*Which season\?[\s\S]*Winter/);
  });

  it("tells the delivery price that Settings has, and nothing about returns the store does not take", async () => {
    const html = await draw("/delivery", { deliveryFee: 200, freeDeliveryThreshold: 5000, returnDays: 0 });
    expect(html).toContain("Rs 200, free on orders of Rs 5,000 or more");
    expect(html).not.toMatch(/return/i);
    expect(await draw("/delivery", { deliveryFee: 200, returnDays: 7 })).toContain("Returns and exchanges");
  });

  it("draws the store's message, and no products, while the store is closed", async () => {
    const html = await draw("/products", { maintenanceMode: true, maintenanceMessage: "Back on Friday" });
    expect(html).toContain("Back on Friday");
    expect(html).not.toContain("Lawn suit");
  });

  it("leaves the page to the browser when an answer is missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const answers = answersFor("/products");
    delete answers["/api/products/filters"];
    expect(await drawPage("/products", { origin: "https://store.test", answers, language: readPageLanguage("/", undefined) })).toBeNull();
  });

  it("draws a home page that shows the questions of the shop", async () => {
    const page = firstPageAt("/")!;
    const home = { sections: [{ _id: "s1", type: "faqs", title: "Good to know", isActive: true }], savedTypes: ["faqs"] };
    const answers: Record<string, unknown> = { ...answersFor("/"), "/api/page-sections/active?pageKey=home": home };
    const alsoAsked = page.then!(answers);
    expect(alsoAsked).toEqual(["/api/faqs/active?limit=100"]);
    answers[alsoAsked[0]!] = { faqs: [{ _id: "f1", question: "Do you deliver to Quetta?", answer: "Yes, in four days." }] };
    expect(await drawPage("/", { origin: "https://store.test", answers, language: readPageLanguage("/", undefined) })).toContain("Do you deliver to Quetta?");
  });

  it("draws the page in the shop's second language, beside one in the first", async () => {
    const settings = { language: "en", secondLanguage: "ur" };
    const language = readPageLanguage("/ur/products/lawn-suit", settings);
    const standard = (await loadWords(language))!;
    const drawing = { origin: "https://store.test", answers: structuredClone(answersFor("/products/lawn-suit", "", settings)), language, words: { ...standard, list: { ...standard.list, "Lawn suit": "لان سوٹ" } } };
    translateAnswers(drawing);
    const [urdu, english] = await Promise.all([drawPage("/ur/products/lawn-suit", drawing), draw("/products/lawn-suit", settings)]);
    expect(urdu).toContain("لان سوٹ");
    expect(urdu).toContain("ٹوکری میں ڈالیں");
    expect(urdu).not.toMatch(/Lawn suit|Add to bag/);
    expect(urdu).toContain('href="/ur/products"');
    // The way to the same page in the other language.
    expect(urdu).toMatch(/href="\/products\/lawn-suit"[^>]*hrefLang="en"|hrefLang="en"[^>]*href="\/products\/lawn-suit"/i);
    expect(english).toContain("Lawn suit");
    expect(english).toContain("Add to bag");
    expect(english).not.toMatch(/لان سوٹ|href="\/ur\/products"/);
  });

  it("tells search engines the name of a page in its language", async () => {
    const seo = { found: true, storeName: "Noor", language: "en", image: "", noindex: false, product: null };
    const say = async (path: string, title: string, titleStart: string | undefined, description: string) => {
      const language = readPageLanguage(path, { language: "en", secondLanguage: "ur" });
      const said = translateSeo({ ...seo, title, titleStart, description }, { origin: "https://store.test", answers: {}, language, words: await loadWords(language) });
      // Without the invisible marks around a name inside a sentence.
      return [said.title, said.description.replace(/[\u2066-\u2069]/g, "")];
    };
    expect(await say("/ur/products", "All products | Noor", "All products", "")).toEqual(["تمام پروڈکٹس | Noor", ""]);
    // The name of a category is the owner's own, and comes translated from the API.
    expect(await say("/ur/categories/lawn", "لان | Noor", "لان", "Browse products in لان")).toEqual(["لان | Noor", "لان کی پروڈکٹس دیکھیں"]);
    expect(await say("/ur/pages/about", "ہم | Noor", "ہم", "Read what we do.")).toEqual(["ہم | Noor", "Read what we do."]);
    expect(await say("/categories/lawn", "Lawn | Noor", "Lawn", "Browse products in Lawn")).toEqual(["Lawn | Noor", "Browse products in Lawn"]);
    expect(await say("/ur/products", "All products | Noor", undefined, "")).toEqual(["All products | Noor", ""]);
  });

  it("lets the main photo go before the app's code, and starts the app in every other case", () => {
    const index = '<html><head><script type="module" crossorigin src="/assets/app.js"></script></head><body><div id="root">wait<!-- end of the first look --></div></body></html>';
    const withPhoto = fillPage(index, {}, ["assets/Page.js"], '<img src="/a.jpg" fetchPriority="high"/>');
    expect(withPhoto).not.toMatch(/<script type="module"|modulepreload" crossorigin/);
    expect(withPhoto).toContain('(["/assets/app.js","/assets/Page.js"], 1200)</script>');
    for (const drawn of [null, "<main>No photo</main>"]) expect(fillPage(index, {}, ["assets/Page.js"], drawn)).toMatch(/<script type="module"[^>]* src="\/assets\/app\.js"><\/script>[\s\S]*href="\/assets\/Page\.js"/);
  });

  it("does not let text from the store out of the data or the styles", () => {
    const evil = "</script></style></body><script>alert(1)</script>";
    const page = fillPage('<html><head></head><body><div id="root">wait<!-- end of the first look --></div></body></html>', { "/api/settings": { settings: { storeName: evil, primaryColor: evil } } }, [], "<main>$& drawn</main>");
    expect(page).not.toContain("<script>alert");
    expect(page.match(/<\/body>/g)).toHaveLength(1);
    expect(page).toContain('<div id="root" data-drawn><main>$& drawn</main></div>');
    const data = /id="first-answers">(.*?)<\/script>/.exec(page)![1]!;
    expect(JSON.parse(data).answers["/api/settings"].settings.storeName).toBe(evil);
  });
});
