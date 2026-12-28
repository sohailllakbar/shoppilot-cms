import { beforeEach, describe, expect, it, vi } from "vitest";
import { cutAtPhotos, isHtml, joinPhotos, linkSign, photoSign, textBlocks, textParts } from "../../../../packages/shared/src/textBlocks";
import { withMovedPhoto, withPhoto, withSign, plainWords } from "../../../admin/app/lib/writtenText";
import { articlePayload, articleState, findProblem, formFromArticle, starters } from "../../../admin/app/journal/articleData";
import type { Article } from "../../../admin/app/journal/types";
import { unfinished } from "../../../admin/app/pages/pageData";
import { createArticleSchema, updateArticleSchema } from "../validations/article.validation.js";
import { minutesToRead } from "../utils/minutes-to-read.js";

// The words, photos and links of a text: written by the admin, kept by the API, shown by the store.

const src = "https://res.cloudinary.com/noor/suit.jpg";
const photo = photoSign(src, "A suit in the shade");

describe("photos and links in a text", () => {
  it("are read from the signs the editor writes", () => {
    expect(textBlocks(`Before\n${photo}\nAfter`)).toEqual([
      { kind: "text", text: "Before" },
      { kind: "photo", src, alt: "A suit in the shade" },
      { kind: "text", text: "After" }
    ]);
    expect(textParts(`See ${linkSign("/products/lawn suit", "our [best] suit")} now`)).toEqual(["See ", { words: "our  best  suit", href: "/products/lawn%20suit" }, " now"]);
    expect(isHtml(photo)).toBe(false);
  });

  it("never lead to an address that could do harm", () => {
    for (const bad of ["[x](javascript:alert(1))", "[x](//evil.com)", "[x](data:text/html,1)", "[1 to 2] days"]) expect(textParts(bad)).toEqual([bad]);
    expect(textBlocks("![x](javascript:alert(1))")).toEqual([{ kind: "text", text: "![x](javascript:alert(1))" }]);
  });

  it("keep their signs behind the invisible marks of an English text on an Urdu page", () => {
    expect(textBlocks(`\u200e## Care\n\n\u200e- One\n- Two\u200e`).map(({ kind }) => kind)).toEqual(["heading", "list"]);
  });

  it("lose nothing in the editor", () => {
    for (const text of ["", "One", `${photo}`, `One\n\n${photo}`, `${photo}\n\nTwo`, `One\n\n${photo}\n\nTwo\n\n${photo}\n\n${photo}\n\nThree`, "One\n\n\n\nTwo\n", " "]) {
      const parts = cutAtPhotos(text);
      expect(parts.map(({ kind }) => kind).join().replace(/words,photo,/g, "")).toBe("words");
      expect(textBlocks(joinPhotos(parts)), text).toEqual(textBlocks(text));
      expect(joinPhotos(cutAtPhotos(joinPhotos(parts)))).toBe(joinPhotos(parts));
    }
  });
});

describe("the text editor", () => {
  it("puts a photo below the paragraph where somebody writes", () => {
    const at = (cursor: number, text = "One\n\nTwo") => textBlocks(withPhoto(cutAtPhotos(text), { part: 0, cursor }, { src, alt: "" })).map((block) => ("text" in block ? block.text : block.kind));
    expect(at(2)).toEqual(["One", "photo", "Two"]);
    expect(at(6)).toEqual(["One", "Two", "photo"]);
    expect(at(0)).toEqual(["photo", "One", "Two"]);
    expect(at(0, "")).toEqual(["photo"]);
  });

  it("moves a photo over one paragraph, and stops at the ends", () => {
    const text = `One\n\nTwo\n\n${photo}`;
    const up = withMovedPhoto(text, 0, -1);
    expect(up).toBe(`One\n\n${photo}\n\nTwo`);
    expect(withMovedPhoto(up, 0, 1)).toBe(text);
    expect(withMovedPhoto(text, 0, 1)).toBe(text);
  });

  it("turns lines into points, steps and headings, and back", () => {
    expect(withSign("One\nTwo", 0, 7, "- ").text).toBe("- One\n- Two");
    expect(withSign("- One\n- Two", 0, 11, "1. ").text).toBe("1. One\n2. Two");
    expect(withSign("1. One\n2. Two", 0, 13, "1. ").text).toBe("One\nTwo");
    // Its neighbours stay what they were.
    expect(textBlocks(withSign("Hello\nCare\nWash it.", 7, 7, "## ").text)).toEqual([{ kind: "text", text: "Hello" }, { kind: "heading", text: "Care" }, { kind: "text", text: "Wash it." }]);
  });

  it("shows only the words in a list", () => {
    expect(plainWords(`## Care\n${photo}\n- See [our suits](/x)`)).toBe("Care\n\nSee our suits");
  });
});

const saved = { _id: "a1", title: "How to wash lawn", slug: "how-to-wash-lawn", content: "Cold water.", status: "published", publishedAt: "2026-12-29T09:30:00.000Z", products: [], topic: "Care" } as unknown as Article;

describe("the form of an article", () => {
  it("is saved as something the API accepts", () => {
    const form = { ...formFromArticle(), title: " How to wash lawn ", content: "Cold water.", products: [{ _id: "6a50000000000000000000a1", name: "Suit", images: [], isActive: true }] };
    const read = createArticleSchema.parse({ body: articlePayload(form) }).body;
    expect(read).toMatchObject({ title: "How to wash lawn", slug: "how-to-wash-lawn", status: "published", products: ["6a50000000000000000000a1"] });
    expect("publishedAt" in read).toBe(false);
    // A title in Urdu has no letters for an address.
    expect(createArticleSchema.parse({ body: articlePayload({ ...form, title: "لان کی دیکھ بھال" }) }).body.slug).toMatch(/^article-/);
  });

  it("sends the day only when it changed, so an article of today does not move to midnight", () => {
    const form = formFromArticle(saved, "Asia/Karachi");
    expect(form.day).toBe("2026-12-29");
    expect("publishedAt" in articlePayload(form, form.day)).toBe(false);
    expect(articlePayload({ ...form, day: "2027-01-05" }, form.day)).toMatchObject({ publishedAt: "2027-01-05" });
    expect(updateArticleSchema.parse({ params: { id: "6a50000000000000000000a1" }, body: articlePayload({ ...form, day: "" }, form.day) }).body.publishedAt).toBeNull();
  });

  it("says in words whether shoppers see it", () => {
    const now = new Date("2026-12-29T12:00:00Z").getTime();
    expect(articleState(saved, "Asia/Karachi", now)).toEqual({ text: "Out since 29 December 2026", isWaiting: false });
    // Midnight in Karachi is still the evening before in London.
    expect(articleState({ status: "published", publishedAt: "2027-01-04T19:00:00.000Z" }, "Asia/Karachi", now)).toEqual({ text: "Comes out on 5 January 2027", isWaiting: true });
    expect(articleState({ status: "draft", publishedAt: null }, "Asia/Karachi", now).text).toBe("Hidden");
  });

  it("starts with something to fill in", () => {
    for (const { name: _name, ...starter } of starters) {
      const form = { ...formFromArticle(), ...starter };
      expect(findProblem(form)).toBe("");
      expect(createArticleSchema.safeParse({ body: articlePayload(form) }).success, starter.title).toBe(true);
      expect(unfinished(starter.title + starter.content).length).toBeGreaterThan(2);
      expect(textBlocks(starter.content).length).toBeGreaterThan(4);
    }
  });
});

describe("minutes to read", () => {
  it("counts words in every language, and no addresses", () => {
    expect(minutesToRead("")).toBe(1);
    expect(minutesToRead("word ".repeat(1000))).toBe(5);
    expect(minutesToRead("کپڑے کی دیکھ ".repeat(200))).toBe(3);
    expect(minutesToRead(`${photo}\n`.repeat(60))).toBe(minutesToRead("A suit in the shade ".repeat(60)));
  });
});

const calls: Array<{ filter: Record<string, unknown>; limit?: number }> = [];
const found = { current: [] as Array<Array<{ _id: string }>> };
vi.mock("../models/article.model.js", async (original) => {
  const query = (call: (typeof calls)[number]) => {
    const chain: Record<string, unknown> = {};
    for (const step of ["select", "sort", "skip"]) chain[step] = () => chain;
    chain.limit = (limit: number) => ((call.limit = limit), chain);
    chain.lean = () => Promise.resolve(found.current.shift() ?? []);
    return chain;
  };
  const ArticleModel = {
    find: (filter: Record<string, unknown>) => (calls.push({ filter }), query(calls.at(-1)!)),
    findOne: () => query({ filter: {} }),
    countDocuments: () => Promise.resolve(1),
    distinct: (_field: string, filter: Record<string, unknown>) => (calls.push({ filter }), Promise.resolve(["Style", "", "Care"]))
  };
  return { ...(await original<object>()), ArticleModel };
});
vi.mock("./productCards.service.js", () => ({ chosenProducts: () => Promise.resolve([]) }));

describe("what a shopper can read", () => {
  beforeEach(() => void (calls.length = 0));

  it("is out, and never waiting or hidden, also in the list of topics", async () => {
    const { listArticles } = await import("./article.service.js");
    const { topics } = await listArticles({ page: 1, limit: 10, live: true, status: "draft" });
    for (const { filter } of calls) expect(filter).toMatchObject({ status: "published", publishedAt: { $lte: expect.any(Date) } });
    expect(topics).toEqual(["Care", "Style"]);
  });

  it("is followed by three others: the same topic first, and none twice", async () => {
    const { getLiveArticle } = await import("./article.service.js");
    found.current = [{ _id: "a1", topic: "Care", products: [] } as never, [{ _id: "a2" }], [{ _id: "a3" }, { _id: "a4" }]];
    const { more } = await getLiveArticle("how-to-wash-lawn");
    expect(more.map(({ _id }) => _id as unknown)).toEqual(["a2", "a3", "a4"]);
    expect(calls[1]).toMatchObject({ filter: { _id: { $nin: ["a1", "a2"] } }, limit: 2 });
  });
});
