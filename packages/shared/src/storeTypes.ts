import { inAmerican, inAmericanUnits, isAmerican, shoeSizesOf, wearsEastern } from "./habits";
import { joinWords, listWords, shopCountry, t } from "./words";

/**
 * What a shop sells decides which questions its owner is asked, and which words the shop uses.
 * docs/STORE_TYPES.md says why. A kind of store is only a list of words and settings: the pages are the
 * same for all of them. Whatever an owner wrote before stays when the kind changes.
 */

/** "choice" takes one answer and "choices" several; both also take an owner's own words. "long" is one or more lines. */
export type FactKind = "text" | "choice" | "choices" | "long" | "yes";

export type ProductFact = {
  key: string;
  label: string;
  kind: FactKind;
  suggestions?: string[];
  example?: string;
  hint?: string;
};

/** Something a shopper chooses before buying. `sets` fill in many at once. */
export type ProductChoice = { name: string; plural: string; suggestions: string[]; sets?: Array<[label: string, choices: string[]]> };

export type StoreType = {
  id: string;
  /** The answer to "What do you sell?". */
  name: string;
  examples: string;
  /** The look of the shop we would start with. */
  look: string;
  productExample: string;
  categoryExamples: string[];
  /** Null: this kind of shop is not asked, but can still add it. */
  size: ProductChoice | null;
  color: ProductChoice | null;
  /** Other choices, offered by name. */
  otherChoices: string[];
  /** Shoppers can open a table with measurements next to the sizes. */
  hasSizeChart: boolean;
  facts: ProductFact[];
  /** The facts beside the price on the product page, the most important first. */
  points: string[];
  /** Above the products that the owner puts beside another one. */
  togetherTitle: string;
  /** The one fact below the name in a list of products: the first of these that is filled in. */
  cardFacts: string[];
  /** Its number in the list of kinds that Google and Meta share. Empty: they find out by themselves. */
  adsCategory: string;
};

const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => String(from + index));
const colours: ProductChoice = { name: "Colour", plural: "Colours", suggestions: ["Black", "White", "Beige", "Brown", "Grey", "Navy", "Green", "Red"] };
const amounts = (...suggestions: string[]): ProductChoice => ({ name: "Size", plural: "Sizes", suggestions });
const onlyWhatYouKnow = "Write only what you know for sure.";
const noHealing = "Do not promise to heal anything, such as acne or eczema. In many countries that is not allowed.";

const care = (...suggestions: string[]): ProductFact => ({ key: "care", label: "Care", kind: "choices", suggestions });
const measurements = (example: string): ProductFact => ({ key: "measurements", label: "Measurements", kind: "text", example });
const mainIngredients = (example: string): ProductFact => ({ key: "main-ingredients", label: "Main ingredients", kind: "long", example, hint: "One on each line, with a colon and what it does." });
const howToUse = (example: string): ProductFact => ({ key: "how-to-use", label: "How to use", kind: "long", example, hint: "One step on each line." });
const allIngredients: ProductFact = { key: "all-ingredients", label: "All ingredients", kind: "long", hint: "Copy the list from the package." };
const warnings: ProductFact = { key: "warnings", label: "Please note", kind: "long", example: "Only for the outside of the body. Keep away from the eyes." };
const afterOpening: ProductFact = { key: "use-after-opening", label: "Use after opening", kind: "choice", suggestions: ["3 months", "6 months", "12 months", "24 months"] };

export const storeTypes: StoreType[] = [
  {
    id: "clothes",
    name: "Clothes",
    examples: "Dresses, suits, shirts, kids' clothes",
    look: "magazine",
    productExample: "Embroidered lawn suit",
    categoryExamples: ["Women", "Men", "Kids"],
    size: {
      name: "Size",
      plural: "Sizes",
      suggestions: ["XS", "S", "M", "L", "XL", "XXL"],
      sets: [
        ["S to XL", ["S", "M", "L", "XL"]],
        ["Kids 2 to 12 years", ["2-3 years", "4-5 years", "6-7 years", "8-9 years", "10-12 years"]],
        ["Shoes 36 to 41", numbers(36, 41)],
        ["Shoes 39 to 45", numbers(39, 45)]
      ]
    },
    color: { ...colours, suggestions: ["Black", "White", "Red", "Maroon", "Pink", "Navy", "Green", "Beige"] },
    otherChoices: ["Fabric", "Sleeves"],
    hasSizeChart: true,
    facts: [
      { key: "fabric", label: "Fabric", kind: "choice", suggestions: ["Cotton", "Lawn", "Linen", "Silk", "Chiffon", "Khaddar", "Denim", "Wool"] },
      { key: "fit", label: "Fit", kind: "choice", suggestions: ["Regular", "Slim", "Loose", "Oversized"] },
      { key: "length", label: "Length", kind: "text", example: "42 inches" },
      { key: "included", label: "What you get", kind: "text", example: "Shirt, trousers and dupatta" },
      { key: "stitching", label: "Stitching", kind: "choice", suggestions: ["Stitched", "Unstitched"] },
      { key: "season", label: "Season", kind: "choices", suggestions: ["Summer", "Winter", "All year"] },
      care("Machine wash cold", "Hand wash", "Dry clean only", "Do not bleach", "Iron on low heat")
    ],
    points: ["fabric", "fit", "included", "stitching"],
    togetherTitle: "Complete the look",
    cardFacts: [],
    adsCategory: "166"
  },
  {
    id: "jewellery",
    name: "Jewellery",
    examples: "Rings, necklaces, earrings, bracelets, watches",
    look: "fine",
    productExample: "Silver ring with a pearl",
    categoryExamples: ["Rings", "Necklaces", "Earrings"],
    size: {
      name: "Ring size",
      plural: "Ring sizes",
      suggestions: ["5", "6", "7", "8", "9", "10"],
      sets: [
        ["5 to 9", numbers(5, 9)],
        ["Can be adjusted", ["Can be adjusted"]]
      ]
    },
    color: { name: "Metal", plural: "Metals", suggestions: ["Gold", "Silver", "Rose gold", "White gold"] },
    otherChoices: ["Chain length", "Stone"],
    hasSizeChart: true,
    facts: [
      { key: "material", label: "Made of", kind: "choice", suggestions: ["Sterling silver", "Gold", "Gold plated silver", "Gold plated brass", "Stainless steel", "Platinum"], hint: onlyWhatYouKnow },
      { key: "purity", label: "Purity", kind: "choice", suggestions: ["925", "14k", "18k", "21k", "22k", "24k"], hint: "What is stamped on the piece." },
      { key: "stone", label: "Stone", kind: "choice", suggestions: ["Diamond", "Moissanite", "Cubic zirconia", "Pearl", "Ruby", "Emerald", "Sapphire"] },
      { key: "stone-weight", label: "Stone weight", kind: "text", example: "0.5 carat" },
      { key: "weight", label: "Weight", kind: "text", example: "3.2 g" },
      measurements("Chain 45 cm, pendant 12 mm"),
      { key: "certificate", label: "Certificate", kind: "text", example: "Comes with a stone certificate", hint: "Only if the piece really comes with one." },
      care("Keep away from water", "Keep away from perfume", "Clean with a soft cloth", "Store it in its box")
    ],
    points: ["material", "stone", "stone-weight", "certificate"],
    togetherTitle: "Wear it with",
    cardFacts: ["material", "stone"],
    adsCategory: "188"
  },
  {
    id: "skincare",
    name: "Skin care and beauty",
    examples: "Creams, serums, sunscreen, make-up",
    look: "soft",
    productExample: "Vitamin C serum",
    categoryExamples: ["Cleansers", "Serums", "Creams"],
    size: amounts("15 ml", "30 ml", "50 ml", "100 ml", "200 ml"),
    color: { name: "Shade", plural: "Shades", suggestions: ["Fair", "Light", "Medium", "Tan", "Deep"] },
    otherChoices: ["Scent"],
    hasSizeChart: false,
    facts: [
      { key: "skin-type", label: "Skin type", kind: "choices", suggestions: ["All skin types", "Dry", "Oily", "Combination", "Normal", "Sensitive"] },
      { key: "helps-with", label: "Helps with", kind: "choices", suggestions: ["Dryness", "Shine", "Dull skin", "Uneven tone", "Fine lines", "Large pores", "Sun protection"], hint: noHealing },
      { key: "amount", label: "Amount", kind: "text", example: "50 ml" },
      { key: "when-to-use", label: "When to use", kind: "choices", suggestions: ["Morning", "Evening"] },
      mainIngredients("Vitamin C: makes the skin look brighter"),
      howToUse("Clean and dry your face."),
      allIngredients,
      afterOpening,
      warnings
    ],
    points: ["skin-type", "helps-with", "when-to-use"],
    togetherTitle: "Complete your routine",
    cardFacts: ["helps-with", "skin-type"],
    adsCategory: "567"
  },
  {
    id: "haircare",
    name: "Hair care",
    examples: "Shampoo, oils, masks, styling",
    look: "warm",
    productExample: "Argan hair oil",
    categoryExamples: ["Shampoo", "Oils", "Masks"],
    size: amounts("50 ml", "100 ml", "200 ml", "250 ml", "400 ml"),
    color: null,
    otherChoices: ["Scent", "Shade"],
    hasSizeChart: false,
    facts: [
      { key: "hair-type", label: "Hair type", kind: "choices", suggestions: ["All hair types", "Dry", "Oily", "Curly", "Straight", "Fine", "Coloured"] },
      { key: "helps-with", label: "Helps with", kind: "choices", suggestions: ["Dryness", "Frizz", "Split ends", "Dull hair", "Tangles", "Heat protection"], hint: "Do not promise that hair grows back. In many countries that is not allowed." },
      { key: "amount", label: "Amount", kind: "text", example: "200 ml" },
      mainIngredients("Argan oil: makes dry ends feel soft"),
      howToUse("Warm two drops in your hands."),
      allIngredients,
      afterOpening,
      warnings
    ],
    points: ["hair-type", "helps-with"],
    togetherTitle: "Complete your routine",
    cardFacts: ["helps-with", "hair-type"],
    adsCategory: "486"
  },
  {
    id: "shoes",
    name: "Shoes and bags",
    examples: "Sneakers, heels, sandals, handbags, wallets",
    look: "bold",
    productExample: "Leather ankle boots",
    categoryExamples: ["Sneakers", "Sandals", "Bags"],
    size: {
      name: "Size",
      plural: "Sizes",
      suggestions: numbers(36, 45),
      sets: [
        ["36 to 41", numbers(36, 41)],
        ["39 to 45", numbers(39, 45)],
        ["Kids 24 to 35", numbers(24, 35)]
      ]
    },
    color: { ...colours, suggestions: ["Black", "White", "Brown", "Tan", "Beige", "Navy", "Red", "Grey"] },
    otherChoices: ["Width"],
    hasSizeChart: true,
    facts: [
      { key: "material", label: "Material", kind: "choice", suggestions: ["Leather", "Suede", "Canvas", "Vegan leather", "Mesh"], hint: onlyWhatYouKnow },
      { key: "fit", label: "Fit", kind: "choice", suggestions: ["True to size", "Runs small, take one size up", "Runs large, take one size down"] },
      { key: "heel", label: "Heel", kind: "text", example: "5 cm" },
      { key: "sole", label: "Sole", kind: "text", example: "Rubber" },
      measurements("30 × 22 × 12 cm"),
      { key: "fits-inside", label: "What fits inside", kind: "text", example: "Phone, wallet, keys and a small bottle" },
      care("Wipe with a damp cloth", "Use leather cream", "Keep dry", "Do not machine wash")
    ],
    points: ["material", "heel", "fits-inside"],
    togetherTitle: "Goes well with",
    cardFacts: ["material"],
    adsCategory: "166"
  },
  {
    id: "perfume",
    name: "Perfume",
    examples: "Perfume, attar, body mist, gift sets",
    look: "fine",
    productExample: "Oud and rose perfume",
    categoryExamples: ["Women", "Men", "For everyone"],
    size: amounts("5 ml", "30 ml", "50 ml", "100 ml"),
    color: null,
    otherChoices: ["Strength"],
    hasSizeChart: false,
    facts: [
      { key: "scent", label: "Scent", kind: "choices", suggestions: ["Fresh", "Citrus", "Floral", "Fruity", "Woody", "Spicy", "Sweet", "Oud"] },
      { key: "top-notes", label: "First, you smell", kind: "text", example: "Bergamot and pink pepper" },
      { key: "middle-notes", label: "Then", kind: "text", example: "Rose and jasmine" },
      { key: "base-notes", label: "What stays", kind: "text", example: "Oud, amber and musk" },
      { key: "strength", label: "Strength", kind: "choice", suggestions: ["Extrait", "Eau de parfum", "Eau de toilette", "Attar", "Body mist"] },
      { key: "lasts", label: "How long it lasts", kind: "choice", suggestions: ["3 to 5 hours", "6 to 8 hours", "More than 8 hours"], hint: "On the skin, as you tried it yourself." },
      { key: "good-for", label: "Good for", kind: "choices", suggestions: ["Every day", "Office", "Evening", "Summer", "Winter"] },
      { key: "for", label: "For", kind: "choice", suggestions: ["Women", "Men", "Everyone"] },
      { key: "amount", label: "Amount", kind: "text", example: "50 ml" }
    ],
    points: ["scent", "lasts", "good-for"],
    togetherTitle: "Goes well with",
    cardFacts: ["scent"],
    adsCategory: "479"
  },
  {
    id: "home",
    name: "Home and gifts",
    examples: "Vases, lamps, cushions, candles, toys",
    look: "warm",
    productExample: "Clay vase",
    categoryExamples: ["Decoration", "Kitchen", "Gifts"],
    size: amounts("Small", "Medium", "Large"),
    color: { ...colours, suggestions: ["White", "Beige", "Brown", "Grey", "Black", "Green", "Blue", "Terracotta"] },
    otherChoices: ["Pattern", "Scent"],
    hasSizeChart: false,
    facts: [
      measurements("20 cm high, 12 cm wide"),
      { key: "material", label: "Material", kind: "choice", suggestions: ["Ceramic", "Glass", "Wood", "Metal", "Cotton", "Clay", "Marble"] },
      { key: "weight", label: "Weight", kind: "text", example: "1.2 kg" },
      { key: "included", label: "What you get", kind: "text", example: "One vase, without flowers" },
      { key: "assembly", label: "Needs to be put together", kind: "yes" },
      { key: "packing", label: "How it is packed", kind: "text", example: "In a strong box with paper filling" },
      care("Wipe with a dry cloth", "Safe in the dishwasher", "Wash by hand", "Keep out of strong sun")
    ],
    points: ["measurements", "material", "packing"],
    togetherTitle: "Goes well with",
    cardFacts: ["measurements", "material"],
    adsCategory: "536"
  },
  {
    id: "electronics",
    name: "Electronics",
    examples: "Earbuds, chargers, speakers, phone cases",
    look: "bold",
    productExample: "Wireless earbuds",
    categoryExamples: ["Earbuds", "Chargers", "Speakers"],
    size: null,
    color: { ...colours, suggestions: ["Black", "White", "Grey", "Blue", "Green", "Red"] },
    otherChoices: ["Storage", "Cable length", "Phone model"],
    hasSizeChart: false,
    facts: [
      { key: "highlight", label: "At a glance", kind: "text", example: "11 hours of music", hint: "The one number that counts. It also stands below the name in your lists." },
      { key: "battery", label: "Battery", kind: "text", example: "11 hours, 40 hours with the case" },
      { key: "charging", label: "Charging", kind: "text", example: "USB-C, full in 90 minutes" },
      { key: "power", label: "Power", kind: "text", example: "20 W" },
      { key: "connection", label: "Connection", kind: "choices", suggestions: ["Bluetooth", "Wi-Fi", "USB-C", "Lightning", "3.5 mm cable"] },
      { key: "works-with", label: "Works with", kind: "choices", suggestions: ["Android", "iPhone", "Windows", "Mac"] },
      { key: "water-protection", label: "Water protection", kind: "choice", suggestions: ["None", "IPX4 (rain and sweat)", "IP67 (short time under water)"], hint: onlyWhatYouKnow },
      { key: "size-and-weight", label: "Size and weight", kind: "text", example: "6 × 5 × 2 cm, 48 g" },
      { key: "in-the-box", label: "In the box", kind: "long", example: "Two earbuds", hint: "One thing on each line." },
      { key: "warranty", label: "Warranty", kind: "choice", suggestions: ["No warranty", "6 months", "12 months", "24 months"], hint: "Only what you will really do for a customer." }
    ],
    points: ["highlight", "battery", "connection", "warranty"],
    togetherTitle: "Works well with",
    cardFacts: ["highlight", "battery", "power"],
    adsCategory: "222"
  },
  {
    id: "other",
    name: "Something else",
    examples: "Books, food, plants, tools, anything",
    look: "clean",
    productExample: "The name on the package",
    categoryExamples: ["New", "Best sellers", "Gifts"],
    size: amounts("Small", "Medium", "Large"),
    color: colours,
    otherChoices: ["Kind", "Weight"],
    hasSizeChart: false,
    facts: [
      { key: "material", label: "Made of", kind: "text" },
      measurements("20 × 15 × 5 cm"),
      { key: "weight", label: "Weight", kind: "text", example: "500 g" },
      { key: "included", label: "What you get", kind: "text" },
      { key: "good-to-know", label: "Good to know", kind: "long" }
    ],
    points: ["material", "measurements", "included"],
    togetherTitle: "Goes well with",
    cardFacts: [],
    adsCategory: ""
  }
];

/** What shops have that were made before this question was asked: all of them sold clothes. */
export const defaultStoreTypeId = "clothes";

const shoeSets: Record<"UK" | "US", Record<string, [label: string, choices: string[]]>> = {
  UK: { "36 to 41": ["3 to 8", numbers(3, 8)], "39 to 45": ["6 to 12", numbers(6, 12)], "Kids 24 to 35": ["Kids 7 to 2", [...numbers(7, 13), "1", "2"]] },
  US: { "36 to 41": ["Women 5 to 10", numbers(5, 10)], "39 to 45": ["Men 7 to 13", numbers(7, 13)], "Kids 24 to 35": ["Kids 8 to 3", [...numbers(8, 13), "1", "2", "3"]] }
};
const ringLetters = ["J", "K", "L", "M", "N", "O", "P", "Q", "R"];

/** The sizes that stand on a box in this country. */
const sizesIn = (type: StoreType, country: string): ProductChoice | null => {
  const { size } = type;
  if (!size) return null;
  if (type.id === "jewellery" && ["United Kingdom", "Ireland", "Australia", "South Africa"].includes(country)) return { ...size, suggestions: ["J", "L", "N", "P", "R", "T"], sets: [["J to R", ringLetters], ...(size.sets ?? []).slice(1)] };
  const system = shoeSizesOf(country);
  if (system === "EU") return size;
  const sets = size.sets?.map(([label, choices]): [string, string[]] => {
    const isInClothes = label.startsWith("Shoes ");
    const own = shoeSets[system][label.replace("Shoes ", "")];
    return own ? [isInClothes ? `Shoes, ${own[0].charAt(0).toLowerCase()}${own[0].slice(1)}` : own[0], own[1]] : [label, choices];
  });
  return { ...size, sets, ...(type.id === "shoes" ? { suggestions: system === "UK" ? numbers(3, 12) : numbers(5, 13) } : {}) };
};

/** What nobody sells or asks for where festive clothes are a dress and a suit. */
const westernWords: Record<string, string> = { "Embroidered lawn suit": "Striped linen shirt", Lawn: "Viscose", Khaddar: "Corduroy", "Shirt, trousers and dupatta": "Dress and belt", "Perfume, attar, body mist, gift sets": "Perfume, oils, body mist, gift sets", "Oud and rose perfume": "Rose and amber perfume", Attar: "Perfume oil" };

/** What the code knows a trade and its questions by. */
const codeNames = new Set(["id", "look", "key", "kind", "adsCategory", "points", "cardFacts"]);
const eachText = <Value>(value: Value, change: (text: string) => string): Value => {
  if (typeof value === "string") return change(value) as Value;
  if (Array.isArray(value)) return value.map((each) => eachText(each, change)) as Value;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, codeNames.has(key) ? each : eachText(each, change)])) as Value;
  return value;
};

const typeIn = (type: StoreType, country: string): StoreType => {
  const isEastern = wearsEastern(country);
  const sized = { ...type, size: sizesIn(type, country), facts: type.facts.filter(({ key }) => isEastern || key !== "stitching"), points: type.points.filter((key) => isEastern || key !== "stitching") };
  const local = isEastern ? sized : eachText(sized, (text) => westernWords[text] ?? text);
  return isAmerican(country) ? eachText(local, (text) => inAmericanUnits(inAmerican(text), { keepsGrams: type.id === "jewellery" })) : local;
};
const typesIn = new Map<string, StoreType>();

/** A trade, with the sizes, examples and words that people know where the shop is. */
export const storeType = (id?: string | null): StoreType => {
  const type = storeTypes.find((each) => each.id === id) ?? storeTypes.find((each) => each.id === defaultStoreTypeId)!;
  const country = shopCountry();
  const key = `${type.id} ${country}`;
  // The same object each time, so that a page does not draw itself again for nothing.
  if (!typesIn.has(key)) typesIn.set(key, typeIn(type, country));
  return typesIn.get(key)!;
};

/** "Colour", "Metal" and "Shade" are the same thing to a shop: something with a small dot and its own photo. */
export const isColourName = (name: string) => /\b(colou?rs?|metals?|shades?)\b/i.test(name);

type Fact = { key: string; type: string; value?: unknown; showOnStorefront?: boolean };

/** The fact below the name of a product in a list, such as "Sterling silver". Empty when the owner gave none. */
export const cardFact = (type: StoreType, attributes: Fact[] | undefined): string => {
  for (const key of type.cardFacts) {
    const found = attributes?.find((attribute) => attribute.key === key && attribute.showOnStorefront !== false);
    const many = Array.isArray(found?.value) ? found.value.slice(0, 2).map(String) : [];
    const text = many.length ? listWords(many.map((value) => t(value))) : typeof found?.value === "string" ? t(found.value.trim()) : "";
    // "Dryness" alone below a cream would say that it makes the skin dry.
    if (text) return key === "helps-with" && many.length ? t("For {needs}", { needs: joinWords(many.map((value) => t(value))).toLowerCase() }) : text;
  }
  return "";
};
