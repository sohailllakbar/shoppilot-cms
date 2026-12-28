import type { Finder, FinderFit, FinderQuestion } from "@shoppilot/shared";

/** What the products of the shop say, as the filters of the store know it. */
export type ShopFacts = {
  sizes: string[];
  colors: Array<{ label: string }>;
  attributes: Array<{ key: string; label: string; values: string[] }>;
  names: { size: string; color: string };
  price: { min: number; max: number } | null;
};
export type Named = { _id: string; name: string };

export const emptyFinder: Finder = { isActive: true, title: "Find the right one", text: "", result: "products", questions: [], steps: [] };
export const emptyQuestion: FinderQuestion = { text: "", isMany: false, answers: [{ label: "", fits: [] }, { label: "", fits: [] }] };

/** Two fits are the same thing when they say the same. */
export const fitKey = ({ by, key = "", value }: FinderFit) => [by, key, value].join("|");

/** Everything an answer can stand for, in the shop's own words. A highest price is asked for by itself. */
export const fitChoices = (shop: ShopFacts, categories: Named[]): Array<{ fit: FinderFit; label: string }> => [
  ...shop.attributes.flatMap(({ key, label, values }) => values.map((value) => ({ fit: { by: "fact" as const, key, value }, label: `${label}: ${value}` }))),
  ...categories.map(({ _id, name }) => ({ fit: { by: "category" as const, value: _id }, label: `Category: ${name}` })),
  ...shop.colors.map(({ label }) => ({ fit: { by: "color" as const, value: label }, label: `${shop.names.color}: ${label}` })),
  ...shop.sizes.map((value) => ({ fit: { by: "size" as const, value }, label: `${shop.names.size}: ${value}` }))
];

/** What was saved, without the fields of the database. */
export const formFromFinder = ({ isActive, title, text, result, questions, steps }: Finder): Finder => ({
  isActive,
  title,
  text,
  result,
  questions: questions.map(({ text: question, isMany, answers }) => ({ text: question, isMany, answers: answers.map(({ label, fits }) => ({ label, fits: fits.map(({ by, key, value }) => (by === "fact" ? { by, key, value } : { by, value })) })) })),
  steps: steps.map(({ label, category }) => ({ label, category }))
});

/** The first thing that is missing, in words that say what to do. */
export const problemOf = ({ title, questions, result, steps }: Finder) => {
  if (!title.trim()) return "Write a title.";
  if (!questions.length) return "Ask at least one question.";
  for (const [index, { text, answers }] of questions.entries()) {
    if (!text.trim()) return `Write question ${index + 1}.`;
    if (answers.length < 2) return `Question ${index + 1} needs at least 2 answers.`;
    if (answers.some(({ label }) => !label.trim())) return `Question ${index + 1} has an answer without words.`;
    if (answers.some(({ fits }) => fits.some(({ by, value }) => by === "price" && !(Number(value) > 0)))) return `Question ${index + 1} has a price that is not a number.`;
  }
  if (result === "routine" && !steps.length) return "A routine needs at least one step.";
  if (result === "routine" && steps.some(({ label, category }) => !label.trim() || !category)) return "Each step needs a name and a category.";
  return "";
};
