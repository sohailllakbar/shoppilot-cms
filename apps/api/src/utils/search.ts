export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const smallWords = new Set(["a", "an", "and", "for", "in", "of", "on", "or", "the", "to", "with"]);
const maxWords = 6;

// Words shoppers use for the same thing. These must match whole words: "men" is not "women".
const sameMeaning = [
  ["women", "woman", "ladies", "lady", "female"],
  ["men", "man", "gents", "male"],
  ["kid", "kids", "child", "children"],
  ["trouser", "trousers", "pant", "pants"],
  ["bag", "bags", "handbag", "handbags", "purse", "purses"],
  ["sneaker", "sneakers", "trainer", "trainers", "joggers"]
];

const singular = (word: string) => {
  if (word.length <= 3 || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return word.slice(0, -3);
  if (/(ss|sh|ch|x|z)es$/.test(word)) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
};

/**
 * One pattern for each word a shopper typed, in any order. A pattern finds the start of a word, so
 * "dresses" finds "dress" and "snea" finds "sneakers". Written so that both JavaScript (flags "iu")
 * and MongoDB (option "i") read it the same way.
 */
export const searchPatterns = (text: string): string[] => {
  const typed = text.toLowerCase().replace(/[’`]/g, "'").split(/[\s,]+/).map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").replace(/'s$/, "")).filter(Boolean);
  const important = typed.filter((word) => !smallWords.has(word));
  const words = [...new Set(important.length ? important : typed)].slice(0, maxWords);

  return words.map((word) => {
    const group = sameMeaning.find((names) => names.includes(word) || names.includes(singular(word)));
    return group ? `(^|[^\\p{L}\\p{N}])(${group.join("|")})('?s)?($|[^\\p{L}\\p{N}])` : `(^|[^\\p{L}\\p{N}])${escapeRegex(singular(word))}`;
  });
};

export type SearchableProduct = {
  name?: string;
  categoryText?: string;
  tags?: string[];
  sku?: string;
  isFeatured?: boolean;
  createdAt?: Date;
};

/** How well a product answers a search. The name says what a product is; a description may only mention it. */
export const scoreProduct = (product: SearchableProduct, patterns: string[], text: string): number => {
  const name = product.name ?? "";
  const labels = product.tags?.join(" , ") ?? "";
  let score = 0;
  for (const pattern of patterns) {
    const word = new RegExp(pattern, "iu");
    if (word.test(name)) score += 10;
    if (word.test(product.categoryText ?? "")) score += 6;
    if (word.test(labels)) score += 4;
  }
  const phrase = text.trim().toLowerCase();
  if (name.toLowerCase() === phrase || product.sku?.toLowerCase() === phrase) score += 100;
  else if (name.toLowerCase().includes(phrase)) score += 5;
  return score;
};

/** Best answer first; equal answers keep the shop's normal order: featured, then newest. */
export const rankProducts = <TProduct extends SearchableProduct>(products: TProduct[], patterns: string[], text: string): TProduct[] =>
  products
    .map((product) => ({ product, score: scoreProduct(product, patterns, text) }))
    .sort(
      (left, right) =>
        right.score - left.score ||
        Number(right.product.isFeatured ?? false) - Number(left.product.isFeatured ?? false) ||
        (right.product.createdAt?.getTime() ?? 0) - (left.product.createdAt?.getTime() ?? 0)
    )
    .map(({ product }) => product);
