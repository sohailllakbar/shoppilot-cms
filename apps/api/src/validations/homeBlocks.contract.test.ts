import { describe, expect, it } from "vitest";
import { promiseIcons, readBeforeAfter, readNeedLinks, readPromiseLine, readStory } from "../../../../packages/shared/src/homeBlocks/blockSettings";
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
      story: { side: "right", tone: "light", link, facts: [{ big: "12", small: "years" }] }
    };
    for (const [type, settings] of Object.entries(saved)) expect(problems(type, settings), type).toEqual([]);
    expect(problems("promise_line", { items: [{ text: "One", icon: Object.keys(promiseIcons).at(-1) }] })).toEqual([]);
    expect(readPromiseLine(saved.promise_line)).toEqual(saved.promise_line);
    expect(readNeedLinks(saved.need_links)).toEqual(saved.need_links);
    expect(readBeforeAfter(saved.before_after)).toEqual(saved.before_after);
    expect(readStory(saved.story)).toEqual(saved.story);
  });

  it("reads broken settings without failing", () => {
    for (const broken of [undefined, null, "x", [], { items: "x", facts: {}, link: 4, before: "javascript:alert(1)" }]) {
      expect(readPromiseLine(broken).items).toEqual([]);
      expect(readNeedLinks(broken).items).toEqual([]);
      expect(readBeforeAfter(broken).before).toBe("");
      expect(readStory(broken).link.type).toBe("none");
    }
  });
});
