import type { QueryFilter } from "mongoose";
import type { Product } from "../models/product.model.js";
import { escapeRegex } from "./search.js";

type ChoiceKind = "size" | "color";

// A jeweller's "Metal" and a make-up shop's "Shade" are colours too. The same words stand in packages/shared/src/storeTypes.ts.
const kindPattern: Record<ChoiceKind, RegExp> = { size: /size/i, color: /\b(colou?rs?|metals?|shades?)\b/i };

/** "M,L" as sent by the storefront. */
export const splitChoices = (value?: string): string[] => [...new Set((value ?? "").split(",").map((item) => item.trim()).filter(Boolean))].slice(0, 30);

/**
 * Products a shopper can really get in the chosen size and colour. When each combination has its own
 * stock, one combination must have both, and be in stock: "M in Black", not "M in White, L in Black".
 */
export const choiceFilters = (query: { size?: string; color?: string }): QueryFilter<Product>[] => {
  const wanted = (["size", "color"] as const).flatMap((kind) => {
    const labels = splitChoices(query[kind]);
    return labels.length ? [{ kind, name: kindPattern[kind], label: new RegExp(`^(${labels.map(escapeRegex).join("|")})$`, "i") }] : [];
  });
  if (!wanted.length) return [];

  return [
    {
      $or: [
        {
          variants: {
            $elemMatch: {
              enabled: { $ne: false },
              stock: { $gt: 0 },
              optionValues: { $all: wanted.map(({ name, label }) => ({ $elemMatch: { optionLabel: name, valueLabel: label } })) }
            }
          }
        },
        {
          $and: [
            { variants: { $not: { $elemMatch: { enabled: { $ne: false } } } } },
            ...wanted.map(({ kind, name, label }) => ({
              $or: [
                { options: { $elemMatch: { name, showOnStorefront: { $ne: false }, choices: { $elemMatch: { enabled: { $ne: false }, label } } } } },
                { "options.0": { $exists: false }, [kind === "size" ? "sizes" : "colors"]: label }
              ]
            }))
          ]
        }
      ]
    }
  ];
};

/**
 * "metal:Gold|metal:Silver|stone:Pearl" as sent by the storefront. Answers to the same question are joined
 * with "or", different questions with "and": gold or silver, with a pearl.
 */
export const factFilters = (value?: string): QueryFilter<Product>[] => {
  const wanted = new Map<string, string[]>();
  for (const part of (value ?? "").split("|").slice(0, 30)) {
    const [key = "", ...rest] = part.split(":");
    const answer = rest.join(":").trim();
    if (key.trim() && answer) wanted.set(key.trim(), [...(wanted.get(key.trim()) ?? []), answer]);
  }
  return [...wanted].map(([key, answers]) => ({
    attributes: {
      $elemMatch: {
        key,
        showOnStorefront: { $ne: false },
        value: { $in: answers.flatMap((answer) => [new RegExp(`^\\s*${escapeRegex(answer)}\\s*$`, "i"), ...(Number.isFinite(Number(answer)) ? [Number(answer)] : []), ...(answer === "Yes" ? [true] : answer === "No" ? [false] : [])]) }
      }
    }
  }));
};

/** Products a shopper pays less for than the usual price. */
export const onSaleFilter = (): QueryFilter<Product> => ({ discountPrice: { $gte: 0 }, $expr: { $lt: ["$discountPrice", "$price"] } });

type FilterableProduct = {
  price: number;
  discountPrice?: number | null;
  sizes?: string[] | null;
  colors?: string[] | null;
  tags?: string[] | null;
  attributes?: Array<{ key: string; label: string; type?: string | null; value?: unknown; showOnStorefront?: boolean | null }> | null;
  options?: Array<{ name: string; showOnStorefront?: boolean | null; choices: Array<{ label: string; colorHex?: string | null; enabled?: boolean | null }> }> | null;
  variants?: Array<{ enabled?: boolean | null; stock?: number | null; optionValues: Array<{ optionLabel: string; valueLabel: string }> }> | null;
};

/** The sizes or colours of a product that a shopper can really get. */
export const readChoices = (product: Omit<FilterableProduct, "price">, kind: ChoiceKind): Array<{ label: string; hex: string }> => {
  const options = product.options ?? [];
  if (!options.length) return ((kind === "size" ? product.sizes : product.colors) ?? []).map((label) => ({ label, hex: "" }));

  const choices = options
    .filter((option) => option.showOnStorefront !== false && kindPattern[kind].test(option.name))
    .flatMap((option) => option.choices.filter((choice) => choice.enabled !== false).map((choice) => ({ label: choice.label, hex: choice.colorHex ?? "" })));
  const variants = product.variants?.filter((variant) => variant.enabled !== false) ?? [];
  if (!variants.length) return choices;
  return choices.filter((choice) =>
    variants.some((variant) => (variant.stock ?? 0) > 0 && variant.optionValues.some((value) => kindPattern[kind].test(value.optionLabel) && value.valueLabel.toLowerCase() === choice.label.toLowerCase()))
  );
};

const letterSizes = ["xxxs", "xxs", "xs", "s", "m", "l", "xl", "xxl", "2xl", "xxxl", "3xl", "4xl", "5xl"];

// Letters first (XS, S, M …), then numbers from small to large, then words such as "One Size".
const sizeRank = (label: string): [number, number] => {
  const letters = letterSizes.indexOf(label.toLowerCase());
  if (letters >= 0) return [0, letters];
  const number = label.match(/^\d+(\.\d+)?/);
  if (!number) return [3, 0];
  return [/^\d+(\.\d+)?$/.test(label) ? 1 : 2, Number(number[0])];
};

const compareSizes = (left: string, right: string) => {
  const [leftGroup, leftOrder] = sizeRank(left);
  const [rightGroup, rightOrder] = sizeRank(right);
  return leftGroup - rightGroup || leftOrder - rightOrder || left.localeCompare(right);
};

/** Answers that shoppers can choose from. A list of ingredients or a sentence is not one of them, and nobody looks for "hand wash". */
const readFacts = (products: FilterableProduct[]) => {
  const questions = new Map<string, { label: string; isFree: boolean; answers: Map<string, { value: string; count: number }>; products: number }>();
  for (const product of products) {
    for (const { key, label, type, value, showOnStorefront } of product.attributes ?? []) {
      if (showOnStorefront === false || type === "textarea" || type === "url" || key === "care" || value === null || value === undefined) continue;
      const answers = (Array.isArray(value) ? value : [value]).map((item) => (item === true ? "Yes" : item === false ? "No" : String(item).trim())).filter((item) => item && item.length <= 40 && !item.includes("|"));
      if (!answers.length) continue;
      const question = questions.get(key) ?? { label, isFree: type === "text" || type === "number", answers: new Map(), products: 0 };
      question.products += 1;
      for (const answer of new Set(answers)) {
        const known = question.answers.get(answer.toLowerCase());
        question.answers.set(answer.toLowerCase(), { value: known?.value ?? answer, count: (known?.count ?? 0) + 1 });
      }
      questions.set(key, question);
    }
  }
  return [...questions]
    // One answer that every product has changes nothing. "3.2 g", "3.4 g" and "4.1 g", one for each ring, help nobody either.
    .filter(([, { isFree, answers, products: answered }]) => (answers.size > 1 || answered < products.length) && (!isFree || answers.size * 2 <= answered))
    .map(([key, { label, answers, products: answered }]) => ({ key, label, answered, values: [...answers.values()].sort((left, right) => right.count - left.count || left.value.localeCompare(right.value)).slice(0, 16).map(({ value }) => value) }))
    .sort((left, right) => right.answered - left.answered)
    .slice(0, 6)
    .map(({ key, label, values }) => ({ key, label, values }));
};

/** What the shop calls it most often: "Colour", "Metal" or "Shade". */
const usualName = (products: FilterableProduct[], kind: ChoiceKind, usual: string) => {
  const names = new Map<string, number>();
  for (const product of products) for (const { name } of product.options ?? []) if (kindPattern[kind].test(name)) names.set(name.trim(), (names.get(name.trim()) ?? 0) + 1);
  const [found = usual] = [...names].sort((left, right) => right[1] - left[1]).map(([name]) => name);
  return /^colou?rs?$/i.test(found) ? "Colour" : found;
};

/** What the filter panel offers for these products, so a shopper never picks something the shop does not sell. */
export const buildCatalogFilters = (products: FilterableProduct[]) => {
  const collect = (kind: ChoiceKind) => {
    const found = new Map<string, { label: string; hex: string; count: number }>();
    for (const product of products) {
      const seen = new Set<string>();
      for (const choice of readChoices(product, kind)) {
        const label = choice.label.trim();
        const key = label.toLowerCase();
        // A comma separates choices in the page address.
        if (!label || label.includes(",") || seen.has(key)) continue;
        seen.add(key);
        const known = found.get(key);
        found.set(key, { label: known?.label ?? label, hex: known?.hex || choice.hex, count: (known?.count ?? 0) + 1 });
      }
    }
    return [...found.values()];
  };

  const tags = new Map<string, string>();
  for (const product of products) for (const tag of product.tags ?? []) if (tag.trim()) tags.set(tag.trim().toLowerCase(), tag.trim());
  const prices = products.map((product) => product.discountPrice ?? product.price);

  return {
    sizes: collect("size").map(({ label }) => label).sort(compareSizes).slice(0, 40),
    colors: collect("color").sort((left, right) => right.count - left.count || left.label.localeCompare(right.label)).slice(0, 24).map(({ label, hex }) => ({ label, hex })),
    tags: [...tags.values()].sort((left, right) => left.localeCompare(right)).slice(0, 16).map((tag) => ({ label: tag, value: tag })),
    attributes: readFacts(products),
    names: { size: usualName(products, "size", "Size"), color: usualName(products, "color", "Colour") },
    price: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    hasSale: products.some((product) => product.discountPrice != null && product.discountPrice < product.price)
  };
};
