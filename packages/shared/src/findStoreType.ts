import { storeTypes, type StoreType } from "./storeTypes";

/** What people call the things of each kind of shop. In a file of its own, so that the store does not carry it. */
const words: Record<string, string> = {
  clothes: "abaya hijab scarf dupatta kurta kurti shalwar kameez saree lawn suit shirt t-shirt jeans trousers jacket coat hoodie sweater dress skirt uniform baby kids boutique fashion fabric sportswear underwear socks tailor bridal cap",
  jewellery: "jewelry ring necklace earring bracelet bangle anklet pendant chain gold silver diamond gem stone wedding watch brooch nose pin",
  skincare: "cream serum sunscreen face wash cleanser toner moisturiser moisturizer lotion lip balm make-up makeup lipstick foundation mascara cosmetics beauty nail polish henna mehndi soap body scrub",
  haircare: "shampoo conditioner hair oil mask wax styling gel hair colour dye brush comb beard wig extensions",
  shoes: "sneaker boot heel sandal slipper loafer khussa chappal bag handbag backpack purse wallet belt luggage suitcase leather",
  perfume: "perfume attar oud fragrance scent body mist cologne deodorant incense bakhoor",
  home: "vase lamp cushion candle toy furniture table chair sofa carpet rug curtain bed sheet towel kitchen crockery plate cup mug decoration decor painting frame clock gift basket garden light mirror",
  electronics: "phone mobile cover case charger cable earbuds headphones speaker power bank smart watch laptop computer keyboard mouse camera gadget appliance fan iron blender gaming console tablet screen protector battery drone",
  other: "book food snack sweets chocolate cake bakery honey spices tea coffee dry fruit plant flower seeds tool car parts bicycle sports gym fitness cricket stationery pen pet cat dog medicine vitamins supplements art craft music instrument grocery"
};

const wordsIn = (text: string) => text.toLowerCase().match(/[a-z]{2,}/g) ?? [];
/** "Boxes" and "dresses" lead to "box" and "dress", "candles" to "candle", "batteries" to "battery". */
const singular = (word: string) => word.replace(/ies$/, "y").replace(/(ss|x|sh|ch)es$/, "$1").replace(/([^s])s$/, "$1");

/** The kinds of shop that fit "handmade candles" or "phone cov", the best one first. Empty when none does. */
export const findStoreTypes = (text: string): StoreType[] => {
  const asked = wordsIn(text).map(singular);
  const points = storeTypes.map((type) => {
    const known = wordsIn(`${type.id} ${type.name} ${type.examples} ${words[type.id] ?? ""}`).map(singular);
    const score = asked.reduce((sum, word) => sum + (known.includes(word) ? 3 : word.length > 2 && known.some((other) => other.startsWith(word)) ? 2 : 0), 0);
    return { type, score };
  });
  return points.filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).map(({ type }) => type);
};
