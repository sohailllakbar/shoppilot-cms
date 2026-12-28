/**
 * Chooses products from a shopper's answers. Categories, sizes and the price have to be right. A fact, such
 * as "Skin type", gives a point when it fits; a product that says something else is left out, so nobody
 * with dry skin gets a cream for oily skin. A product that says nothing about it stays, without a point.
 */
export type Fit = { by: "fact" | "category" | "size" | "color" | "price"; key?: string; value: string };
export type Answer = { label: string; fits: Fit[] };
export type Question = { text: string; isMany: boolean; answers: Answer[] };

export type FinderProduct = {
  id: string;
  category: string;
  price: number;
  isFeatured: boolean;
  facts: Array<{ key: string; values: string[] }>;
  /** Only what is in stock. */
  sizes: string[];
  colors: string[];
};

export type Found = { id: string; reasons: string[] };

const plain = (text: string) => text.trim().toLowerCase();
const same = (one: string, other: string) => plain(one) === plain(other);
/** "All skin types" and "Everyone" fit whatever somebody answers. */
const fitsEverybody = (value: string) => /^(all|any|every(one|body|thing)?|for everyone)\b/i.test(value.trim());

/** "yes", "no", or "unknown" when the product says nothing about it. */
const factFits = (product: FinderProduct, { key = "", value }: Fit) => {
  const values = product.facts.find((fact) => fact.key === key)?.values ?? [];
  if (!values.length) return "unknown";
  return values.some((own) => same(own, value) || fitsEverybody(own)) ? "yes" : "no";
};

/** What has to be right, whatever else fits. Several of one kind are joined with "or". */
const isPossible = (product: FinderProduct, fits: Fit[]) => {
  const of = (by: Fit["by"]) => fits.filter((fit) => fit.by === by);
  const [categories, sizes, prices] = [of("category"), of("size"), of("price")];
  if (categories.length && !categories.some(({ value }) => value === product.category)) return false;
  if (sizes.length && !sizes.some(({ value }) => product.sizes.some((size) => same(size, value)))) return false;
  return !prices.length || prices.some(({ value }) => product.price <= Number(value));
};

type Chosen = { isMany: boolean; fits: Fit[] };

const rate = (product: FinderProduct, questions: Chosen[]) => {
  const reasons: string[] = [];
  let points = 0;
  let isAgainst = false;
  for (const { isMany, fits } of questions) {
    const facts = fits.filter(({ by }) => by === "fact");
    const colors = fits.filter(({ by, value }) => by === "color" && product.colors.some((color) => same(color, value)));
    const answers = facts.map((fit) => ({ fit, says: factFits(product, fit) }));
    const right = [...answers.filter(({ says }) => says === "yes").map(({ fit }) => fit.value), ...colors.map(({ value }) => value)];
    if (right.length) {
      points += 1;
      reasons.push(...right);
    } else if (!isMany && answers.length && answers.every(({ says }) => says === "no")) isAgainst = true;
  }
  return { product, points, isAgainst, reasons: [...new Set(reasons)] };
};

/** The best ones first. `chosen` has the places of the answers of each question; a question without one was skipped. */
export const chooseProducts = (products: FinderProduct[], questions: Question[], chosen: number[][]): Found[] => {
  const answered = questions.flatMap(({ isMany, answers }, index) => {
    const fits = (chosen[index] ?? []).flatMap((place) => answers[place]?.fits ?? []);
    return fits.length ? [{ isMany, fits }] : [];
  });
  const rated = products.filter((product) => answered.every(({ fits }) => isPossible(product, fits))).map((product) => rate(product, answered));
  const asksForPoints = answered.some(({ fits }) => fits.some(({ by }) => by === "fact" || by === "color"));
  const good = rated.filter(({ isAgainst }) => !isAgainst);
  // With a small shop everything may be against: then nothing is better than wrong advice.
  const withPoints = asksForPoints ? good.filter(({ points }) => points > 0) : good;
  return withPoints.sort((one, other) => other.points - one.points || Number(other.product.isFeatured) - Number(one.product.isFeatured)).map(({ product, reasons }) => ({ id: product.id, reasons }));
};

/** One product for each step of a routine, the best that is left. A step without one is left out. */
export const chooseRoutine = (products: FinderProduct[], questions: Question[], chosen: number[][], steps: Array<{ label: string; category: string }>) => {
  const used = new Set<string>();
  return steps.flatMap(({ label, category }) => {
    const [best] = chooseProducts(products.filter((product) => product.category === category && !used.has(product.id)), questions, chosen);
    if (!best) return [];
    used.add(best.id);
    return [{ label, ...best }];
  });
};

/** "0.1_1.0-2": question 0 with answer 1, question 1 with the answers 0 and 2. Short, for the address of the page. */
export const readChosen = (text: string, questions: Question[]): number[][] => {
  const chosen = questions.map((): number[] => []);
  for (const part of text.split("_").slice(0, 20)) {
    const [question = "", places = ""] = part.split(".");
    const at = Number(question);
    const asked = questions[at];
    if (!question || !asked) continue;
    const found = places.split("-").filter((place) => /^\d{1,2}$/.test(place)).map(Number).filter((place) => place < asked.answers.length);
    chosen[at] = asked.isMany ? [...new Set(found)] : found.slice(0, 1);
  }
  return chosen;
};
