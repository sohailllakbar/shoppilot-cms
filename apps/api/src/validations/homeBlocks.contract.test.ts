import { describe, expect, it } from "vitest";
import { journalPath, promiseIcons, questionsOf, readBeforeAfter, readJournal, readNeedLinks, readPromiseLine, readQuestions, readStory, readTextBlock } from "../../../../packages/shared/src/homeBlocks/blockSettings";
import { listArticlesSchema } from "./article.validation";
import { createPageSectionSchema } from "./pageSection.validation";

const problems = (type: string, settings: unknown) => {
  const checked = createPageSectionSchema.safeParse({ body: { pageKey: "home", type, settings } });
  return checked.success ? [] : checked.error.issues.map((issue) => issue.message);
};

describe("the newer blocks of the home page", () => {
  it("accepts what the forms of the admin write, and the store reads the same back", () => {
    const link = { type: "category" as const, value: "lawn", label: "Lawn" };
    const saved = {
      promise_line: { items: [...Object.keys(promiseIcons), "none"].slice(0, 8).map((icon) => ({ text: "Free delivery", icon })), tone: "dark", speed: "slow" },
      need_links: { items: [{ label: "For a wedding", image: "https://res.cloudinary.com/a/b.jpg", link }, { label: "Dry skin", image: "", link }], shape: "round" },
      before_after: { before: "https://a.test/1.jpg", after: "https://a.test/2.jpg", beforeLabel: "Day 1", afterLabel: "Day 28", note: "Real photos", ratio: 0.8 },
      story: { side: "right", tone: "light", link, facts: [{ big: "12", small: "years" }] },
      faqs: { most: 4, topic: "shipping" },
      journal: { most: 6, topic: "Care & washing" }
    };
    for (const [type, settings] of Object.entries(saved)) expect(problems(type, settings), type).toEqual([]);
    expect(problems("promise_line", { items: [{ text: "One", icon: Object.keys(promiseIcons).at(-1) }] })).toEqual([]);
    expect(readPromiseLine(saved.promise_line)).toEqual(saved.promise_line);
    expect(readNeedLinks(saved.need_links)).toEqual(saved.need_links);
    expect(readBeforeAfter(saved.before_after)).toEqual(saved.before_after);
    expect(readStory(saved.story)).toEqual(saved.story);
    expect(readQuestions(saved.faqs)).toEqual(saved.faqs);
    expect(readJournal(saved.journal)).toEqual(saved.journal);
    expect(listArticlesSchema.parse({ query: Object.fromEntries(new URL(journalPath(readJournal(saved.journal)), "https://a.test").searchParams) }).query).toMatchObject({ limit: 6, topic: "Care & washing" });
    expect(problems("content", { align: "left", tone: "soft" })).toEqual([]);
    expect(readTextBlock({ align: "left", tone: "soft" })).toEqual({ align: "left", tone: "soft" });
  });

  it("reads broken settings without failing", () => {
    for (const broken of [undefined, null, "x", [], { items: "x", facts: {}, link: 4, before: "javascript:alert(1)" }]) {
      expect(readPromiseLine(broken).items).toEqual([]);
      expect(readNeedLinks(broken).items).toEqual([]);
      expect(readBeforeAfter(broken).before).toBe("");
      expect(readStory(broken).link.type).toBe("none");
      expect(readQuestions(broken)).toEqual({ most: 6, topic: "" });
      expect(readJournal(broken)).toEqual({ most: 3, topic: "" });
      expect(readTextBlock(broken)).toEqual({ align: "center", tone: "light" });
    }
  });

  it("shows the questions of one topic, and says when there are more", () => {
    const faqs = ["shipping", "returns", "shipping", "shipping"].map((category, id) => ({ id, category }));
    expect(questionsOf(faqs, { most: 2, topic: "shipping" })).toEqual({ shown: [faqs[0], faqs[2]], hasMore: true });
    expect(questionsOf(faqs, { most: 6, topic: "" })).toEqual({ shown: faqs, hasMore: false });
  });
});
