import { inAmerican, inAmericanUnits, isAmerican, paysAtTheDoor, shoeSizesOf, wearsEastern } from "../utils/habits.js";
import { kitsForWest } from "./elsewhere.js";
import { places, type Place } from "./places.js";
import type { KitCategory, ShopKit } from "./types.js";
import { kitWords } from "./words.js";

const priceIn = ({ rate, step }: Place, rupees: number) => Math.max(step, Math.round((rupees * rate) / step) * step);

const eachText = <Value>(value: Value, change: (text: string) => string): Value => {
  if (typeof value === "string") return (value.startsWith("https://") ? value : change(value)) as Value;
  if (Array.isArray(value)) return value.map((each) => eachText(each, change)) as Value;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, eachText(each, change)])) as Value;
  return value;
};

/** Every text of the kit, and the addresses made from them. What the code knows the kit by stays. */
const inOtherWords = ({ type, look, colours, hero, ...words }: ShopKit, change: (text: string) => string): ShopKit => ({ type, look, colours, hero: (wish) => eachText(hero(wish), change), ...eachText(words, change) });

const withoutCash: Array<[text: string, instead: string]> = [
  ["Pay when it arrives", "The whole price before you order"],
  ["Can I pay when it arrives?", "How can I pay?"],
  ["Yes. Choose cash on delivery at the checkout.", "You choose a way to pay at the checkout. You see the whole price there before you order."],
  [" You can also pay when it arrives.", ""]
];

/** In the United Kingdom a ring has a letter, and everywhere shoes have the numbers of the country. The chart still says what they are elsewhere. */
const inOwnSizes = (kit: ShopKit, country: string): ShopKit => {
  const shoes = shoeSizesOf(country);
  const hasLetters = ["United Kingdom", "Ireland", "Australia", "South Africa"].includes(country);
  const own = (chart: KitCategory["sizeChart"]) => (chart?.columns.includes("UK size") ? (hasLetters ? { column: "UK size", was: "US size" } : null) : chart?.columns.includes("Foot length") && shoes !== "EU" ? { column: shoes, was: "EU" } : null);
  const names = new Map<string, Map<string, string>>();
  const categories = kit.categories.map((category) => {
    const chart = category.sizeChart;
    const change = own(chart);
    if (!chart || !change) return category;
    const at = chart.columns.indexOf(change.column);
    names.set(category.key, new Map(chart.rows.map(([size = "", ...values]) => [size, values[at]!])));
    return { ...category, sizeChart: { ...chart, columns: chart.columns.map((column, index) => (index === at ? change.was : column)), rows: chart.rows.map(([size = "", ...values]) => [values[at]!, ...values.map((value, index) => (index === at ? size : value))]) } };
  });
  if (!names.size) return kit;
  return { ...kit, categories, products: kit.products.map((product) => (product.sizes && names.has(product.category) ? { ...product, sizes: product.sizes.map((size) => names.get(product.category)!.get(size) ?? size) } : product)) };
};

const inches = (kit: ShopKit): ShopKit => ({
  ...kit,
  categories: kit.categories.map((category) => {
    const chart = category.sizeChart;
    if (chart?.unit !== "cm") return category;
    const isLength = (index: number) => !/^(EU|UK|US)$/.test(chart.columns[index]!);
    // A foot is measured more exactly than a waist: half an inch is more than one size.
    const inInches = (value: string, index: number) => (isLength(index) ? String(chart.columns[index] === "Foot length" ? Math.round(Number(value) / 0.254) / 10 : Math.round((Number(value) / 2.54) * 2) / 2) : value);
    return { ...category, sizeChart: { ...chart, unit: "in" as const, rows: chart.rows.map(([size = "", ...values]) => [size, ...values.map(inInches)]) } };
  })
});

/** The kit as a shop in this country would write it: its prices, pieces, sizes, ways to pay and words. */
export const kitIn = (kit: ShopKit, place: Place): ShopKit => {
  const { country } = place;
  const pieces = (wearsEastern(country) ? undefined : kitsForWest[kit.type]) ?? kit;
  const priced: ShopKit = { ...pieces, products: pieces.products.map((product) => ({ ...product, price: priceIn(place, product.price) })) };
  const paid = paysAtTheDoor(country) ? priced : inOtherWords(priced, (text) => withoutCash.find(([cash]) => cash === text)?.[1] ?? withoutCash.slice(3).reduce((left, [cash, instead]) => left.replace(cash, instead), text));
  const sized = inOwnSizes(paid, country);
  if (!isAmerican(country)) return sized;
  const say = (text: string) => inAmericanUnits(inAmerican(text), { keepsGrams: kit.type === "jewellery" });
  return { ...inOtherWords(inches(sized), say), words: eachText(kitWords[kit.type], inAmerican) };
};

/** One trade as it is in every country, for finding what a kit once brought: the shop may have moved since. */
export const kitInAllPlaces = (kit: ShopKit) => [kit, ...places.map((place) => kitIn(kit, place))];
