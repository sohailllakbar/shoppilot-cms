import { describe, expect, it } from "vitest";
import { chooseProducts, chooseRoutine, readChosen, type Fit, type FinderProduct, type Question } from "./finder.js";

const fact = (key: string, ...values: string[]) => ({ key, values });
const product = (id: string, category: string, price: number, ...facts: ReturnType<typeof fact>[]): FinderProduct => ({ id, category, price, isFeatured: false, facts, sizes: [], colors: [] });
const fits = (key: string, value: string): Fit => ({ by: "fact", key, value });
const answer = (label: string, ...own: Fit[]) => ({ label, fits: own });

const questions: Question[] = [
  { text: "Your skin?", isMany: false, answers: [answer("Dry", fits("skin-type", "Dry")), answer("Shiny", fits("skin-type", "Oily"), fits("skin-type", "Combination"))] },
  { text: "What bothers you?", isMany: true, answers: [answer("Dull", fits("helps-with", "Dull skin")), answer("Lines", fits("helps-with", "Fine lines"))] },
  { text: "How much?", isMany: false, answers: [answer("Up to 2000", { by: "price", value: "2000" }), answer("Any")] }
];
const rich = product("rich", "creams", 1800, fact("skin-type", "Dry", "Normal"), fact("helps-with", "Dryness"));
const bright = product("bright", "serums", 2500, fact("skin-type", "All skin types"), fact("helps-with", "Dull skin", "Fine lines"));
const mat = product("mat", "creams", 1500, fact("skin-type", "oily"), fact("helps-with", "Shine"));
const plainSoap = product("soap", "cleansers", 500);
const all = [plainSoap, mat, rich, bright];
const ids = (...chosen: number[][]) => chooseProducts(all, questions, chosen).map(({ id }) => id);

describe("choosing products from answers", () => {
  it("never suggests something for another skin type", () => {
    expect(ids([0], [], [])).toEqual(["rich", "bright"]);
    expect(ids([1], [], [])).toEqual(["mat", "bright"]);
  });

  it("puts what fits more answers first, and says why", () => {
    expect(chooseProducts(all, questions, [[0], [0, 1], []])).toEqual([
      { id: "bright", reasons: ["Dry", "Dull skin", "Fine lines"] },
      { id: "rich", reasons: ["Dry"] }
    ]);
  });

  it("keeps to the price, always", () => {
    expect(ids([0], [0], [0])).toEqual(["rich"]);
    expect(ids([0], [0], [1])).toEqual(["bright", "rich"]);
    expect(ids([], [], [0])).toEqual(["soap", "mat", "rich"]);
  });

  it("rather suggests nothing than something wrong", () => {
    expect(chooseProducts([mat], questions, [[0], [], []])).toEqual([]);
    // It says nothing about the skin, but it helps with nothing they named either.
    expect(chooseProducts([plainSoap], questions, [[0], [0], []])).toEqual([]);
  });

  it("shows everything when somebody skips every question", () => {
    expect(ids([], [], [])).toHaveLength(4);
  });

  it("needs the category and a size that is there", () => {
    const shoes: Question[] = [
      { text: "What?", isMany: false, answers: [answer("Boots", { by: "category", value: "boots" }), answer("Bags", { by: "category", value: "bags" })] },
      { text: "Size?", isMany: false, answers: [answer("40", { by: "size", value: "40" })] },
      { text: "Colour?", isMany: true, answers: [answer("Black", { by: "color", value: "Black" })] }
    ];
    const boot = (id: string, sizes: string[], colors: string[]) => ({ ...product(id, "boots", 1), sizes, colors });
    const shop = [boot("a", ["40"], ["Brown"]), boot("b", ["41"], ["Black"]), boot("c", ["40", "41"], ["black"])];
    expect(chooseProducts(shop, shoes, [[0], [0], []]).map(({ id }) => id)).toEqual(["a", "c"]);
    expect(chooseProducts(shop, shoes, [[0], [0], [0]])).toEqual([{ id: "c", reasons: ["Black"] }]);
    expect(chooseProducts(shop, shoes, [[1], [], []])).toEqual([]);
  });
});

describe("a routine", () => {
  const steps = [{ label: "Clean", category: "cleansers" }, { label: "Treat", category: "serums" }, { label: "Protect", category: "creams" }];

  it("has the best product for each step, and leaves out a step without one", () => {
    const gel = product("gel", "cleansers", 900, fact("skin-type", "Dry"));
    expect(chooseRoutine([...all, gel], questions, [[0], [0], []], steps)).toEqual([
      { label: "Clean", id: "gel", reasons: ["Dry"] },
      { label: "Treat", id: "bright", reasons: ["Dry", "Dull skin"] },
      { label: "Protect", id: "rich", reasons: ["Dry"] }
    ]);
    expect(chooseRoutine(all, questions, [[1], [], [0]], steps).map(({ id }) => id)).toEqual(["mat"]);
  });

  it("uses a product once", () => {
    expect(chooseRoutine([rich], questions, [[], [], []], [steps[2]!, steps[2]!]).map(({ id }) => id)).toEqual(["rich"]);
  });
});

it("reads the answers from the address, whatever somebody writes there", () => {
  expect(readChosen("0.1_1.0-1", questions)).toEqual([[1], [0, 1], []]);
  expect(readChosen("0.0-1_1.1-1-9_7.1_x_2.-3_", questions)).toEqual([[0], [1], []]);
  expect(readChosen("", questions)).toEqual([[], [], []]);
});
