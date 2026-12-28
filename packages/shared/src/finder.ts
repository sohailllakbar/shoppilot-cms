import { storeType } from "./storeTypes";

/** The questions that lead a shopper to the right product. The API chooses the products (utils/finder.ts). */
export type FinderFit = { by: "fact" | "category" | "size" | "color" | "price"; key?: string; value: string };
export type FinderAnswer = { label: string; fits: FinderFit[] };
export type FinderQuestion = { text: string; isMany: boolean; answers: FinderAnswer[] };
export type FinderStep = { label: string; category: string };
export type Finder = { isActive: boolean; title: string; text: string; result: "products" | "routine"; questions: FinderQuestion[]; steps: FinderStep[] };

/** The answers in the address of the page: "0.1_2.0-3" is question 0 with answer 1, and question 2 with two answers. */
export const answersToText = (chosen: number[][]) => chosen.flatMap((places, question) => (places.length ? [`${question}.${places.join("-")}`] : [])).join("_");
export const answersFromText = (text: string, count: number) => {
  const chosen = Array.from({ length: count }, (): number[] => []);
  for (const part of text.split("_")) {
    const [question = "", places = ""] = part.split(".");
    if (/^\d{1,2}$/.test(question) && Number(question) < count) chosen[Number(question)] = places.split("-").filter((place) => /^\d{1,2}$/.test(place)).map(Number);
  }
  return chosen;
};

/** What the shop's own products say, as the filters of the store know it. */
type ShopFacts = {
  attributes: Array<{ key: string; label: string; values: string[] }>;
  colors: Array<{ label: string }>;
  names: { color: string };
  price: { min: number; max: number } | null;
  categories: Array<{ _id: string; name: string }>;
};

type Preset = { by: "fact" | "category" | "color"; key?: string; text: string; isMany?: boolean; words?: Record<string, string> };

const price: Record<string, string> = { skincare: "How much may one product cost?", haircare: "How much may one product cost?" };
const what: Preset = { by: "category", text: "What are you looking for?" };
const colour: Preset = { by: "color", text: "Which colours do you like?", isMany: true };

/** The questions a good salesperson would ask, the most important first. */
const presets: Record<string, Preset[]> = {
  skincare: [
    { by: "fact", key: "skin-type", text: "How does your skin feel most of the time?", words: { Dry: "Dry or tight", Oily: "Shiny", Combination: "Shiny on the nose, dry on the cheeks", Normal: "Just fine", Sensitive: "It gets red easily" } },
    { by: "fact", key: "helps-with", text: "What would you like to change?", isMany: true }
  ],
  haircare: [
    { by: "fact", key: "hair-type", text: "What is your hair like?", isMany: true },
    { by: "fact", key: "helps-with", text: "What bothers you?", isMany: true }
  ],
  perfume: [
    { by: "fact", key: "for", text: "Who is it for?" },
    { by: "fact", key: "scent", text: "What do you like to smell?", isMany: true },
    { by: "fact", key: "good-for", text: "When will you wear it?", isMany: true }
  ],
  jewellery: [what, { by: "color", text: "Which metal do you wear?", isMany: true }, { by: "fact", key: "stone", text: "Which stone do you like?", isMany: true }],
  clothes: [what, { by: "fact", key: "season", text: "For which time of the year?" }, { by: "fact", key: "fabric", text: "Which fabric feels good to you?", isMany: true }, colour],
  shoes: [what, { by: "fact", key: "material", text: "Which material do you like?", isMany: true }, colour],
  home: [what, { by: "fact", key: "material", text: "Which material do you like?", isMany: true }, colour],
  electronics: [what, { by: "fact", key: "works-with", text: "What do you use it with?" }, { by: "fact", key: "connection", text: "How should it connect?", isMany: true }],
  other: [what, colour]
};

const titles: Record<string, [title: string, text: string]> = {
  skincare: ["Find your routine", "A few short questions, and we show you what fits your skin."],
  haircare: ["Find your routine", "A few short questions, and we show you what your hair needs."],
  perfume: ["Find your scent", "Tell us what you like, and we show you what to try first."]
};

const roundPrice = (value: number) => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, value))) - 1) * 5;
  return Math.max(step, Math.round(value / step) * step);
};

/** Two limits between the cheapest and the dearest product, and "it does not matter". */
const priceAnswers = ({ min, max }: { min: number; max: number }, money: (value: number) => string): FinderAnswer[] => {
  const limits = [...new Set([1 / 3, 2 / 3].map((part) => roundPrice(min + (max - min) * part)))].filter((limit) => limit >= min && limit < max);
  return limits.length ? [...limits.map((limit): FinderAnswer => ({ label: `Up to ${money(limit)}`, fits: [{ by: "price", value: String(limit) }] })), { label: "It does not matter", fits: [] }] : [];
};

const forEverybody = /^(all|any|every)/i;

/** Ready-made questions for this kind of shop, only with answers that its own products can fit. */
export const suggestFinder = (typeId: string | null | undefined, shop: ShopFacts, money: (value: number) => string): Finder => {
  const type = storeType(typeId);
  const isRoutine = type.id === "skincare" || type.id === "haircare";
  const answersFor = ({ by, key, words = {} }: Preset): FinderAnswer[] => {
    if (by === "category") return shop.categories.slice(0, 8).map(({ _id, name }) => ({ label: name, fits: [{ by, value: _id }] }));
    if (by === "color") return shop.colors.slice(0, 8).map(({ label }) => ({ label, fits: [{ by, value: label }] }));
    const values = shop.attributes.find((attribute) => attribute.key === key)?.values ?? [];
    // In the order of the product form, which is the one people expect. An owner's own words come last.
    const usual = type.facts.find((fact) => fact.key === key)?.suggestions ?? [];
    const place = (value: string) => (usual.includes(value) ? usual.indexOf(value) : usual.length);
    return values.filter((value) => !forEverybody.test(value)).sort((one, other) => place(one) - place(other)).slice(0, 8).map((value) => ({ label: words[value] ?? value, fits: [{ by, key, value }] }));
  };
  const asked = (presets[type.id] ?? presets.other!).map((preset) => ({ text: preset.text, isMany: preset.isMany ?? false, answers: answersFor(preset) }));
  const cost = shop.price ? [{ text: price[type.id] ?? "How much would you like to spend?", isMany: false, answers: priceAnswers(shop.price, money) }] : [];
  const [title, text] = titles[type.id] ?? ["Find the right one", "A few short questions, and we show you what fits."];
  return {
    isActive: true,
    title,
    text,
    result: isRoutine && shop.categories.length > 1 ? "routine" : "products",
    questions: [...asked, ...cost].filter(({ answers }) => answers.length > 1),
    steps: isRoutine ? shop.categories.slice(0, 6).map(({ _id, name }) => ({ label: name, category: _id })) : []
  };
};
