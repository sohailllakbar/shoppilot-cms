import { describe, expect, it } from "vitest";
import { answersFromText, answersToText, storeTypes, suggestFinder, type Finder } from "../../../../packages/shared/src";
import { emptyFinder, emptyQuestion, fitChoices, fitKey, formFromFinder, problemOf, type ShopFacts } from "../../../admin/app/website-builder/finder/finderForm";
import { shopKits } from "../shopKits/index.js";
import { productFields } from "../shopKits/records.js";
import { saveFinderSchema } from "../validations/finder.validation.js";
import { buildCatalogFilters, readChoices } from "./catalog-filters.js";
import { chooseProducts, chooseRoutine, readChosen, type FinderProduct } from "./finder.js";

const money = (value: number) => `Rs ${value.toLocaleString("en")}`;
const id = (number: number) => String(number + 1).padStart(24, "0");

/** A new shop of each kind, with its sample products, as the database would hold it. */
const shopOf = (type: string) => {
  const kit = Object.values(shopKits).find((each) => each.type === type)!;
  const categories = kit.categories.map(({ name }, index) => ({ _id: id(index), name }));
  const products = kit.products.map((product, index) => ({ ...productFields(kit, product, index, "T"), category: id(kit.categories.findIndex(({ key }) => key === product.category)) }));
  const filters = buildCatalogFilters(products as never) as unknown as ShopFacts;
  const forFinder = products.map((product, index): FinderProduct => ({
    id: String(index),
    category: product.category,
    price: product.price,
    isFeatured: false,
    facts: ((product.attributes ?? []) as Array<{ key: string; value: unknown }>).map(({ key, value }) => ({ key, values: (Array.isArray(value) ? value : [value]).map(String) })),
    sizes: readChoices(product as never, "size").map(({ label }) => label),
    colors: readChoices(product as never, "color").map(({ label }) => label)
  }));
  return { categories, filters, products: forFinder, ready: suggestFinder(type, { ...filters, categories }, money) };
};

describe("the ready-made questions", () => {
  it.each(storeTypes.map(({ id: type }) => type))("%s: can be saved, and every single answer finds something in a new shop", (type) => {
    const { ready, products, filters, categories } = shopOf(type);
    expect(ready.questions.length).toBeGreaterThanOrEqual(2);
    expect(problemOf(ready)).toBe("");
    const { body } = saveFinderSchema.parse({ body: ready });
    expect(formFromFinder(body as Finder)).toEqual(ready);

    const known = new Set(fitChoices(filters, categories).map(({ fit }) => fitKey(fit)));
    ready.questions.forEach((question, at) =>
      question.answers.forEach((answer, place) => {
        for (const fit of answer.fits) if (fit.by !== "price") expect(known).toContain(fitKey(fit));
        const chosen = readChosen(`${at}.${place}`, ready.questions);
        const found = ready.result === "routine" ? chooseRoutine(products, ready.questions, chosen, ready.steps) : chooseProducts(products, ready.questions, chosen);
        expect(found.length, `${question.text} ${answer.label}`).toBeGreaterThan(0);
      })
    );
  });

  it("asks nothing that the products cannot answer", () => {
    const empty = suggestFinder("skincare", { attributes: [], colors: [], names: { color: "Shade" }, price: null, categories: [] }, money);
    expect(empty.questions).toEqual([]);
  });
});

describe("the form", () => {
  it("says what is missing", () => {
    expect(problemOf(emptyFinder)).toContain("at least one question");
    expect(problemOf({ ...emptyFinder, questions: [emptyQuestion] })).toBe("Write question 1.");
    const question = { text: "What?", isMany: false, answers: [{ label: "A", fits: [] }, { label: "", fits: [] }] };
    expect(problemOf({ ...emptyFinder, questions: [question] })).toContain("answer without words");
    const priced = { ...question, answers: [{ label: "A", fits: [{ by: "price" as const, value: "" }] }, { label: "B", fits: [] }] };
    expect(problemOf({ ...emptyFinder, questions: [priced] })).toContain("price");
    const fine = { ...question, answers: [{ label: "A", fits: [] }, { label: "B", fits: [] }] };
    expect(problemOf({ ...emptyFinder, questions: [fine] })).toBe("");
    expect(problemOf({ ...emptyFinder, questions: [fine], result: "routine" })).toContain("at least one step");
  });
});

it("writes the answers into the address, and the API reads the same", () => {
  const { ready } = shopOf("skincare");
  const chosen = ready.questions.map(({ isMany }) => (isMany ? [0, 2] : [1]));
  const text = answersToText(chosen);
  expect(answersFromText(text, ready.questions.length)).toEqual(chosen);
  expect(readChosen(text, ready.questions)).toEqual(chosen);
  expect(answersToText([[], [1], []])).toBe("1.1");
});
