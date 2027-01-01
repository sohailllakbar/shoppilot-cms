import type { StoreTypeId } from "../models/settings.model.js";
import { clothes } from "./clothes.js";
import { photoHero } from "./heroes.js";
import { jewellery } from "./jewellery.js";
import { categories, closeUp, collections, needs, newest, newsletter, onSale, photo, promises, questions, reviews, shopTheLook, story, toCategory, toCollection, toPage } from "./parts.js";
import type { KitProduct, ShopKit } from "./types.js";

/**
 * Two trades show festive clothes and bridal sets from Pakistan and India. In a country where hardly anybody
 * wears them, the same shop starts with these pieces instead.
 */

const near = (id: string, x: number, y: number, zoom = 1.8) => closeUp(id, x, y, zoom, "1:1");

/** The products with these names make room for others, also wherever the kit points to them. */
const withOthers = (kit: ShopKit, others: Record<string, KitProduct>): Pick<ShopKit, "products" | "collections" | "demo"> => {
  const nameIn = (name: string) => others[name]?.name ?? name;
  return {
    products: kit.products.map((product) => others[product.name] ?? { ...product, ...(product.goesWith ? { goesWith: product.goesWith.map(nameIn) } : {}) }),
    collections: kit.collections.map((collection) => ({ ...collection, products: collection.products.map(nameIn) })),
    demo: {
      ...kit.demo,
      soldOut: nameIn(kit.demo.soldOut),
      reviews: kit.demo.reviews.filter(([product]) => !others[product]),
      messages: [["Delivery before Friday", "Hello, if I order today, will it be here before Friday?"]]
    }
  };
};

const wear = ["S", "M", "L", "XL"];
const camelCoat: KitProduct = {
  name: "Camel Wrap Coat", category: "coats", price: 16900, sizes: wear, images: [photo("1539533018447-63fcce2678e3"), closeUp("1539533018447-63fcce2678e3", 0.5, 0.3)], short: "A soft wool coat that closes with a belt.",
  text: "A coat to the knee with a wide collar. The belt holds it closed, and two deep pockets keep your hands warm.\n\nDry clean only.", tags: ["coat", "wool", "winter"], featured: true, label: "New", stock: 4,
  photoStory: [{ image: closeUp("1539533018447-63fcce2678e3", 0.5, 0.3, 1.6, "4:5"), title: "Warm, and never heavy", text: "The wool is soft and thick, so one thin layer below it is enough. Tie the belt, or let it hang." }],
  answers: { fabric: "Wool", fit: "Regular", length: "102 cm", included: "Coat and belt", season: ["Winter"], care: ["Dry clean only"] }, goesWith: ["Maroon Corduroy Dress", "Woven Leather Handbag"]
};
const biker: KitProduct = {
  name: "Black Leather Jacket", category: "coats", price: 24900, sizes: wear, images: [photo("1551028719-00167b16eac5"), closeUp("1551028719-00167b16eac5", 0.55, 0.6)], short: "Real leather that gets better every year.",
  text: "A short jacket with a zip to the side and a belt at the waist. New leather is a little stiff. After some weeks it has your shape.\n\nWipe with a dry cloth, and keep it away from heaters.", tags: ["jacket", "leather"], stock: 3,
  answers: { fabric: "Leather", fit: "Slim", season: ["All year"], care: ["Wipe with a dry cloth", "Use leather cream"] }, goesWith: ["White Linen Shirt", "Canvas and Suede Sneakers"]
};
const bomber: KitProduct = {
  name: "Rust Bomber Jacket", category: "coats", price: 8900, sizes: wear, images: [photo("1591047139829-d91aecb6caea"), closeUp("1591047139829-d91aecb6caea", 0.5, 0.45)], short: "A light jacket for the days in between.",
  text: "Smooth fabric, a zip and soft edges at the neck, the sleeves and the waist. It folds small, so it also fits into a bag.\n\nWash cold, inside out.", tags: ["jacket", "casual"], featured: true, label: "New",
  answers: { fabric: "Nylon", fit: "Regular", season: ["All year"], care: ["Machine wash cold", "Do not bleach"] }, goesWith: ["Easy Khaki Trousers", "Canvas and Suede Sneakers"]
};
const coats = { "Purple Silk Saree": biker, "Red and Gold Festive Saree": bomber, "Mint Gharara Set": camelCoat };
const weChoose = "We choose every piece by hand: warm coats, good suits, and simple clothes for all the other days.";
const clothesElsewhere = withOthers(clothes, coats);

const clothesForWest: ShopKit = {
  ...clothes,
  ...clothesElsewhere,
  tagline: "Coats, dresses, suits and everyday wear",
  description: "Coats, everyday dresses, suits and shoes. Chosen by hand.",
  metaDescription: "Coats, dresses, suits and shoes, with a size chart for every piece.",
  categories: clothes.categories.map((category) =>
    category.key === "eastern"
      ? { key: "coats", name: "Coats and jackets", description: "The layer that everybody sees first.", image: photo("1551488831-00ddcb6c6bd3"), sizeChart: { unit: "cm", note: "Measured flat on a table, all around. There is room for a sweater below.", columns: ["Chest", "Waist", "Hip"], rows: [["S", "98", "90", "100"], ["M", "104", "96", "106"], ["L", "110", "102", "112"], ["XL", "117", "109", "119"]] } }
      : category
  ),
  products: clothesElsewhere.products.map((product) =>
    product.name === "Red Floral Belted Dress"
      ? { ...product, short: "Printed cotton with a woven belt.", text: "A bright dress in light printed cotton. The belt comes with it.\n\nWash cold, dry in the shade.", tags: ["dress", "cotton", "summer"], answers: { ...product.answers, fabric: "Cotton" } }
      : product
  ),
  collections: [
    { ...clothes.collections[0]!, image: photo("1595777457583-95e059d581b8"), products: ["Long Red Evening Dress", "Checked Three Piece Suit", "Floral Stiletto Heels", "Woven Leather Handbag", "Formal Cotton Shirt"] },
    { ...clothes.collections[1]!, products: ["Camel Wrap Coat", "Black Leather Jacket", "Maroon Corduroy Dress", "Crochet Shoulder Wrap", "Easy Khaki Trousers", "Green Suede Brogues"] },
    clothes.collections[2]!
  ],
  hero: ({ corner }) =>
    photoHero(
      {
        image: { url: photo("1539533018447-63fcce2678e3"), width: 3238, height: 4857 },
        alt: "A woman in a camel coat with a belt, on stone steps",
        focal: { x: 50, y: 28 },
        phoneFocal: { x: 50, y: 30 },
        eyebrow: "New season",
        heading: "Warm layers for cold days",
        description: "Coats, jackets, easy dresses and fine suits, chosen by hand.",
        button: ["Shop coats and jackets", toCategory("Coats and jackets")],
        second: ["See everyday wear", toCategory("Women")]
      },
      corner
    ),
  home: [
    promises("soft", ["Pay when it arrives", "cash"], ["Every piece is chosen with care", "shield"], ["A size chart for every piece", "heart"], ["A person answers your questions", "chat"]),
    categories("Shop by category"),
    newest("New arrivals"),
    shopTheLook("Shop the look", "One suit, ready for the big day", photo("1594938298603-c8148c4dae35"), 0.8, [{ product: "Checked Three Piece Suit", x: 34, y: 52 }, { product: "Formal Cotton Shirt", x: 50, y: 12 }]),
    onSale("On sale now"),
    needs(
      "What are you looking for?",
      "round",
      ["For a wedding", toCollection("Wedding season"), photo("1595777457583-95e059d581b8")],
      ["For the office", toCategory("Men"), photo("1621072156002-e2fccdc0b176")],
      ["For every day", toCategory("Women"), photo("1585487000160-6ebcfceb0d03")],
      ["Shoes to go with it", toCategory("Shoes and bags"), photo("1543163521-1bf539c55dd2")]
    ),
    story({ title: "Clothes that you keep", subtitle: "Our story", text: `${weChoose}\n\nWhat we would not wear ourselves, we do not sell.`, image: photo("1551488831-00ddcb6c6bd3"), button: "Read more about us", link: toPage("About us") }),
    collections("Collections"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New pieces, before everybody else", "One short email from time to time. No more.")
  ],
  pages: clothes.pages.map((page) => ({
    ...page,
    content: page.content.replace("We choose every piece by hand: festive sets for the big evenings, and simple clothes for all the other days.", weChoose).replace("Cotton, lawn and linen", "Cotton and linen")
  }))
};

const plated = { material: "Gold plated brass", care: ["Keep away from water", "Keep away from perfume", "Store it in its box"] };
const necklaces: Record<string, KitProduct> = {
  "Leaf Necklace Set": { name: "Leaf Pendant Necklace", category: "necklaces", price: 4200, images: [photo("1620656798579-1984d9e87df7"), near("1620656798579-1984d9e87df7", 0.78, 0.66, 2.2)], short: "One golden leaf on a fine chain.", text: "A small leaf with fine lines, like a real one from an old tree. It sits just below the collar.\n\nThe chain can be made shorter or longer.", tags: ["pendant", "gold"], answers: { ...plated, measurements: "Chain 42 to 48 cm, leaf 2.5 cm", weight: "5 g" }, goesWith: ["Classic Golden Hoops"] },
  "Lace Necklace Set": { name: "Ocean Stone Pendant", category: "necklaces", price: 5600, images: [photo("1599643477877-530eb83abc8e"), near("1599643477877-530eb83abc8e", 0.45, 0.55)], short: "A deep blue-green stone on a golden chain.", text: "A cut stone that changes with the light: almost black in the evening, like the sea at noon.\n\nIt is heavy enough to stay in its place.", tags: ["pendant", "gold", "party"], stock: 0, answers: { ...plated, stone: "Crystal", measurements: "Chain 60 cm, stone 2 cm", weight: "14 g" }, goesWith: ["Classic Golden Hoops"] },
  "Festive Pearl Necklace": { name: "White Pearl Necklace", category: "necklaces", price: 11900, images: [photo("1515562141207-7a88fb7ce338"), near("1515562141207-7a88fb7ce338", 0.45, 0.6)], short: "One row of white pearls, with a flower that closes it.", text: "Round pearls in one size, each with its own small knot. The flower at the end is the lock, so you can also wear it at the front.\n\nPut it on last, after perfume and cream.", tags: ["pearl", "wedding"], featured: true, label: "New", stock: 4, answers: { material: "Sterling silver", stone: "Pearl", measurements: "45 cm long, pearls 8 mm", care: ["Keep away from perfume", "Clean with a soft cloth", "Store it in its box"] }, photoStory: [{ image: closeUp("1515562141207-7a88fb7ce338", 0.45, 0.6, 1.5, "4:5"), title: "A knot after every pearl", text: "The knots keep the pearls apart, so they do not rub. And if the thread ever breaks, you lose only one." }], goesWith: ["Halo Stud Earrings", "Crystal Leaf Earrings"] }
};
const jewelleryElsewhere = withOthers(jewellery, necklaces);
const bridal = photo("1742627032795-1dfb552448ce");
const pearls = photo("1515562141207-7a88fb7ce338");

const jewelleryForWest: ShopKit = {
  ...jewellery,
  ...jewelleryElsewhere,
  categories: jewellery.categories.map((category) => (category.key === "necklaces" ? { ...category, description: "Fine chains, pendants and pearls, for every day and for the big ones.", image: photo("1620656798579-1984d9e87df7") } : category)),
  products: jewelleryElsewhere.products.map((product) => ({ ...product, text: product.text.replace("bright enough for Eid", "bright enough for a party") })),
  collections: jewelleryElsewhere.collections.map((collection) => (collection.slug === "for-the-wedding" ? { ...collection, description: "Pearls and bright stones, for the bride and her sisters.", image: pearls } : { ...collection, description: collection.description.replace("from thin hoops to full sets", "from thin hoops to wide chains") })),
  home: jewellery.home.map((section) => {
    const items = section.settings?.items as Array<{ image?: string }> | undefined;
    return items?.some(({ image }) => image === bridal) ? { ...section, settings: { ...section.settings, items: items.map((item) => (item.image === bridal ? { ...item, image: pearls } : item)) } } : section;
  })
};

export const kitsForWest: Partial<Record<StoreTypeId, ShopKit>> = { clothes: clothesForWest, jewellery: jewelleryForWest };
