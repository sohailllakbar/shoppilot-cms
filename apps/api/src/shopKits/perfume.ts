import { splitHero } from "./heroes.js";
import { categories, closeUp, favourites, needs, newsletter, onSale, photo, promises, questions, reviews, story, toCollection, toEverything, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.6) => closeUp(id, x, y, zoom, "4:5");
const petals = photo("1585768750637-ada36319a484");
const wood = photo("1542214999-026997ec6cb5");
const spice = photo("1727911583982-f3a5b2e2912a");
const smoke = photo("1692941630865-c46333738dcc");

export const perfume: ShopKit = {
  type: "perfume",
  look: "fine",
  colours: { primary: "#6d3b3f", secondary: "#a8744a" },
  tagline: "Scents that stay in the memory",
  description: "Perfumes, oils and small sets to try. In plain words: what you smell first, then, and at the end.",
  metaDescription: "Perfumes, attar and small sets, with every note in plain words: what you smell first, what comes then, and what stays.",
  categories: [
    { key: "women", name: "For women", description: "Flowers, soft woods and a little sugar.", image: photo("1733660227163-01bc46e0d7d7") },
    { key: "men", name: "For men", description: "Wood, spice and clean air.", image: photo("1647507653704-bde7f2d6dbf0") },
    { key: "everyone", name: "For everyone", description: "Scents that do not ask who you are.", image: photo("1705899844877-81bb0a0665c1") },
    { key: "sets", name: "Oils and sets", description: "Attar without alcohol, and small bottles to try.", image: photo("1718466044521-d38654f3ba0a") }
  ],
  products: [
    { name: "Cool Linen Mist", category: "everyone", price: 1900, images: [photo("1597317628840-d3472f7aa7fc"), near("1597317628840-d3472f7aa7fc", 0.5, 0.55)], short: "Clean sheets on a line in the sun.", text: "A light mist for the body and the pillow. It is there for a while, and then it is gone.\n\nGood after a shower and on very hot days.", tags: ["fresh", "summer"], answers: { scent: ["Fresh"], "top-notes": "Lemon leaf", "middle-notes": "Cotton flower", "base-notes": "White musk", strength: "Body mist", lasts: "3 to 5 hours", "good-for": ["Every day", "Summer"], for: "Everyone", amount: "150 ml" } },
    { name: "Peach Morning", category: "women", price: 4200, images: [photo("1676240733894-b3535de9bcb9"), near("1676240733894-b3535de9bcb9", 0.5, 0.6)], short: "Ripe fruit and a soft smile.", text: "Sweet, but not like candy. The peach is there at the start, and a warm skin scent stays.\n\nA friendly perfume for the first cup of tea.", tags: ["fruity", "sweet"], answers: { scent: ["Fruity", "Sweet"], "top-notes": "Peach and pear", "middle-notes": "Peony", "base-notes": "Vanilla and soft musk", strength: "Eau de toilette", lasts: "3 to 5 hours", "good-for": ["Every day", "Summer"], for: "Women", amount: "50 ml" } },
    { name: "Blue Hour", category: "men", price: 5400, images: [photo("1608721279136-cd41b752fa41"), near("1608721279136-cd41b752fa41", 0.5, 0.6)], short: "The sky just after the sun is gone.", text: "It starts cold like sea air, and gets warm after an hour. Clean enough for the office, deep enough for the evening.", tags: ["fresh", "evening"], stock: 0, answers: { scent: ["Fresh", "Woody"], "top-notes": "Sea salt and mint", "middle-notes": "Lavender", "base-notes": "Cedar and amber", strength: "Eau de toilette", lasts: "3 to 5 hours", "good-for": ["Office", "Evening"], for: "Men", amount: "100 ml" } },
    { name: "Cedar Walk", category: "men", price: 5900, images: [photo("1594125311687-3b1b3eafa9f4"), near("1594125311687-3b1b3eafa9f4", 0.52, 0.45)], short: "A path between old trees, after the rain.", text: "Dry wood and green leaves. It is quiet and close to the skin, so only people near you notice it.", tags: ["woody", "office"], answers: { scent: ["Woody", "Fresh"], "top-notes": "Green leaves and pepper", "middle-notes": "Cedar", "base-notes": "Vetiver and moss", strength: "Eau de parfum", lasts: "6 to 8 hours", "good-for": ["Every day", "Office"], for: "Men", amount: "50 ml" } },
    { name: "Two for the Bag", category: "sets", price: 3600, images: [photo("1571206508927-2ef3026ada5d"), near("1571206508927-2ef3026ada5d", 0.45, 0.5)], short: "One bottle for home, a small one for the way.", text: "A soft white scent in two sizes. Fill the small one again and take it with you.\n\nIt comes in a box, ready to give.", tags: ["set", "gift"], answers: { scent: ["Floral", "Fresh"], "top-notes": "White tea", "middle-notes": "Lily", "base-notes": "Soft musk", strength: "Eau de toilette", lasts: "3 to 5 hours", "good-for": ["Every day"], for: "Everyone", amount: "30 ml and 8 ml" } },
    { name: "Clear Day", category: "everyone", price: 4900, images: [photo("1720423514789-15a33e59fc81"), near("1720423514789-15a33e59fc81", 0.5, 0.6)], short: "Fresh air in a heavy glass.", text: "Lemon, ginger and nothing that shouts. A scent for people who do not like perfume.\n\nPut it on your shirt, not only on the skin, and it stays longer.", tags: ["citrus", "fresh"], answers: { scent: ["Citrus", "Fresh"], "top-notes": "Lemon and ginger", "middle-notes": "Green tea", "base-notes": "White wood", strength: "Eau de toilette", lasts: "3 to 5 hours", "good-for": ["Every day", "Office", "Summer"], for: "Everyone", amount: "100 ml" } },
    { name: "Garden Smoke", category: "everyone", price: 7400, images: [photo("1716857591457-7d7fa45199c6"), near("1716857591457-7d7fa45199c6", 0.6, 0.6)], short: "A small fire at the end of the garden.", text: "Smoke, dry leaves and a drop of honey. It is warm and a little wild.\n\nOne spray is enough. Two are a party.", tags: ["woody", "winter"], featured: true, answers: { scent: ["Woody", "Spicy"], "top-notes": "Black pepper", "middle-notes": "Incense and dry leaves", "base-notes": "Honey and burnt wood", strength: "Eau de parfum", lasts: "More than 8 hours", "good-for": ["Evening", "Winter"], for: "Everyone", amount: "50 ml" }, goesWith: ["Rose Attar"] },
    { name: "Honey Wood", category: "men", price: 6400, images: [photo("1638295916768-459f6cf440bc"), near("1638295916768-459f6cf440bc", 0.5, 0.6)], short: "Warm, golden and a bit sweet.", text: "Sandalwood with honey on top. It feels like a good jacket: not loud, but everybody sees it.", tags: ["woody", "sweet"], featured: true, answers: { scent: ["Woody", "Sweet"], "top-notes": "Orange peel", "middle-notes": "Honey and cinnamon", "base-notes": "Sandalwood", strength: "Eau de parfum", lasts: "6 to 8 hours", "good-for": ["Office", "Evening", "Winter"], for: "Men", amount: "50 ml" }, goesWith: ["Try Them All"] },
    { name: "Quiet Jasmine", category: "women", price: 6200, images: [photo("1792656574221-8f1bbb6b8309"), photo("1792656574260-0e96d231abdc")], short: "White flowers by an open window.", text: "Jasmine can be loud. This one is not. It is soft, a little green, and stays near you.\n\nThe white stone on top is heavy and cool in the hand.", tags: ["floral", "wedding"], featured: true, label: "New", answers: { scent: ["Floral"], "top-notes": "Green pear", "middle-notes": "Jasmine and orange flower", "base-notes": "White wood", strength: "Eau de parfum", lasts: "6 to 8 hours", "good-for": ["Every day", "Evening"], for: "Women", amount: "50 ml" }, goesWith: ["Two for the Bag"] },
    { name: "Rose Attar", category: "sets", price: 3900, images: [photo("1655892813573-a63fb0e084e4"), near("1655892813573-a63fb0e084e4", 0.5, 0.5, 1.8)], short: "One drop of oil, a whole garden.", text: "Rose oil without alcohol. Put one drop on the wrist and one behind the ear.\n\nIt starts strong, and becomes soft and warm on the skin.", tags: ["attar", "floral"], featured: true, answers: { scent: ["Floral", "Woody"], "top-notes": "Fresh rose", "middle-notes": "Rose and saffron", "base-notes": "Sandalwood", strength: "Attar", lasts: "More than 8 hours", "good-for": ["Evening", "Winter"], for: "Everyone", amount: "12 ml" }, goesWith: ["Night Oud"] },
    { name: "Night Oud", category: "men", price: 9800, images: [photo("1647507653704-bde7f2d6dbf0"), near("1647507653704-bde7f2d6dbf0", 0.5, 0.35)], short: "Dark wood, a little smoke, no light.", text: "Real evening air. The oud is deep and dry, and a touch of rose makes it round.\n\nTry it on your skin for an hour before you decide. Oud is different on everybody.", tags: ["oud", "evening"], featured: true, label: "New", answers: { scent: ["Oud", "Spicy"], "top-notes": "Saffron", "middle-notes": "Dark rose", "base-notes": "Oud and leather", strength: "Extrait", lasts: "More than 8 hours", "good-for": ["Evening", "Winter"], for: "Men", amount: "50 ml" }, photoStory: [{ image: smoke, title: "First, the smoke", text: "Saffron and a thin line of smoke. It is there for ten minutes, then it makes room." }, { image: wood, title: "What stays is wood", text: "Dry, dark and warm. You will still find it on your scarf in the morning." }], goesWith: ["Rose Attar", "Try Them All"] },
    { name: "White Stone", category: "everyone", price: 6900, images: [photo("1705899844877-81bb0a0665c1"), photo("1705899853374-d91c048b81d2")], short: "Warm stones after a day at the sea.", text: "Salt, dry wood and clean skin. It smells like a holiday that nobody else knows about.\n\nGood for every day and for every month.", tags: ["fresh", "everyday"], featured: true, label: "New", answers: { scent: ["Fresh", "Woody"], "top-notes": "Sea salt and bergamot", "middle-notes": "Sage", "base-notes": "Driftwood and musk", strength: "Eau de parfum", lasts: "6 to 8 hours", "good-for": ["Every day", "Office", "Summer"], for: "Everyone", amount: "50 ml" }, goesWith: ["Clear Day"] },
    { name: "Try Them All", category: "sets", price: 4900, images: [photo("1718466044521-d38654f3ba0a"), near("1718466044521-d38654f3ba0a", 0.45, 0.6)], short: "Five small bottles. Take your time.", text: "You cannot smell a perfume on a screen. So take five small ones, and wear each of them for a day.\n\nThen you know which one is yours.", tags: ["set", "gift"], featured: true, label: "New", answers: { scent: ["Fresh", "Floral", "Woody", "Oud"], "good-for": ["Every day", "Evening"], for: "Everyone", amount: "5 × 8 ml" }, goesWith: ["White Stone", "Silk and Amber"] },
    { name: "Golden Hour", category: "women", price: 7200, images: [photo("1733660227168-444e3c751a1e"), near("1733660227168-444e3c751a1e", 0.5, 0.55)], short: "The last warm light of the day.", text: "Orange flower, almond and warm sand. It is sunny at the start and soft as skin at the end.", tags: ["sweet", "summer"], featured: true, label: "New", answers: { scent: ["Floral", "Sweet"], "top-notes": "Orange and almond", "middle-notes": "Orange flower", "base-notes": "Tonka and warm amber", strength: "Eau de parfum", lasts: "6 to 8 hours", "good-for": ["Evening", "Summer"], for: "Women", amount: "100 ml" }, goesWith: ["Quiet Jasmine"] },
    { name: "Silk and Amber", category: "women", price: 7900, images: [photo("1733660227163-01bc46e0d7d7"), near("1733660227163-01bc46e0d7d7", 0.5, 0.55)], short: "Soft like fabric, warm like skin.", text: "The one that people ask about. Rose at the start, vanilla in the middle, and a warm amber that stays on your scarf.\n\nWear it when it is cold outside.", tags: ["sweet", "evening"], featured: true, label: "New", answers: { scent: ["Sweet", "Floral", "Spicy"], "top-notes": "Pink pepper and rose", "middle-notes": "Vanilla and iris", "base-notes": "Amber, benzoin and musk", strength: "Eau de parfum", lasts: "More than 8 hours", "good-for": ["Evening", "Winter"], for: "Women", amount: "100 ml" }, photoStory: [{ image: petals, title: "First, you smell roses", text: "Fresh petals with a little pink pepper. Bright and open, for the first quarter of an hour." }, { image: spice, title: "Then it gets warm", text: "Vanilla and soft spice come through. This is the part that people notice when you hug them." }], goesWith: ["Rose Attar", "Two for the Bag"] }
  ],
  collections: [
    { name: "Flowers", slug: "flowers", description: "Rose, jasmine and orange flower.", image: petals, products: ["Quiet Jasmine", "Silk and Amber", "Golden Hour", "Rose Attar", "Two for the Bag"] },
    { name: "Wood and smoke", slug: "wood-and-smoke", description: "Oud, cedar and small fires.", image: wood, products: ["Night Oud", "Garden Smoke", "Cedar Walk", "Honey Wood", "Rose Attar"] },
    { name: "Sweet and warm", slug: "sweet-and-warm", description: "Vanilla, honey and spice for cold days.", image: spice, products: ["Silk and Amber", "Honey Wood", "Golden Hour", "Peach Morning"] },
    { name: "Fresh and light", slug: "fresh-and-light", description: "Sea air, lemon and clean linen.", image: photo("1597317628840-d3472f7aa7fc"), products: ["White Stone", "Clear Day", "Cool Linen Mist", "Blue Hour", "Cedar Walk"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1733660227163-01bc46e0d7d7"), width: 2586, height: 4596 },
        alt: "A round bottle of amber perfume on golden silk",
        focal: { x: 50, y: 50 },
        photo: "right",
        ground: "#2b1a17",
        colours: { heading: "#fdf6ee", text: "#dccabd", eyebrow: "#d9a878" },
        eyebrow: "Perfume, attar and small sets",
        heading: "A scent is how people remember you",
        description: "We tell you in plain words what you smell first, what comes then, and what stays.",
        button: ["See all scents", toEverything],
        second: ["Find your scent", toPage("Find your scent")]
      },
      look
    ),
  home: [
    promises("light", ["Every note in plain words", "heart"], ["Small bottles to try first", "gift"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    needs("What do you like?", "tall", ["Flowers", toCollection("Flowers"), petals], ["Wood and smoke", toCollection("Wood and smoke"), wood], ["Sweet and warm", toCollection("Sweet and warm"), spice], ["Fresh and light", toCollection("Fresh and light"), photo("1597317628840-d3472f7aa7fc")]),
    favourites("The ones people ask about"),
    story({ title: "Try before you decide", subtitle: "Small bottles", text: "Nobody can smell a perfume on a screen, and on every skin it is a little different.\n\nSo take five small bottles home. Wear one each day, and see which one you miss.", image: photo("1718466044521-d38654f3ba0a"), button: "See oils and sets", link: { type: "category", value: "oils-and-sets", label: "Oils and sets" }, tone: "dark", side: "left" }),
    categories("Shop by category"),
    onSale("On sale now"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New scents, before everybody else", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Scents that stay in the memory.", content: "A smell can bring back a whole day: your grandmother's garden, a wedding, the first rain.\n\nWe look for scents that can do that. And we describe them in plain words, because \"an oriental fougère\" does not help anybody.\n\nOn every page you read what you smell first, what comes after half an hour, and what is still there in the evening.\n\nIf you are not sure, start with a small bottle. Or write to us. A person answers, not a machine." },
    { title: "Find your scent", slug: "find-your-scent", excerpt: "Three questions, and you know where to start.", content: "## What do you like to smell?\n\n- A garden in spring: look at Flowers.\n- A wooden house, a fire, old books: look at Wood and smoke.\n- A bakery, honey, warm milk: look at Sweet and warm.\n- The sea, lemon, clean clothes: look at Fresh and light.\n\n## When will you wear it?\n\n- For work: something light that stays close to you.\n- For the evening: something deeper that lasts longer.\n- In summer fresh scents feel good. In winter warm ones do.\n\n## How do you try it?\n\n- Spray it on the skin, not on paper.\n- Do not rub.\n- Wait for one hour. The first five minutes are only the beginning." },
    { title: "Make it last", slug: "make-it-last", excerpt: "Where to put it, and where to keep it.", content: "## Where to put it\n\n- On the wrists, the neck and behind the ears. The skin is warm there.\n- On skin with a little cream, it stays longer.\n- One spray on the scarf stays until tomorrow. Try it on a hidden place first, because oil can leave a mark.\n\n## Where to keep it\n\n- In a drawer or in its box, away from the sun.\n- Not in the bathroom. Warm and wet air is bad for it.\n\n## Please note\n\n- Perfume can burn. Keep it away from fire.\n- Do not use it on skin that is hurt." }
  ],
  faqs: [
    ["What is the difference between the strengths?", "Extrait and attar are the strongest, then eau de parfum, then eau de toilette. A body mist is the lightest.", "products"],
    ["How do I know if I like it?", "Take a small set first. The page \"Find your scent\" also helps.", "products"],
    ["Is attar made with alcohol?", "No. Attar is a perfume oil without alcohol.", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Perfumes",
    soldOut: "Blue Hour",
    sale: { name: "Summer scents", percent: 20, collection: { name: "Summer scents", slug: "summer-scents", description: "Six light scents for hot days, for less.", image: photo("1676240733894-b3535de9bcb9"), products: ["Peach Morning", "Cool Linen Mist", "Cedar Walk", "Two for the Bag", "Clear Day", "Garden Smoke"] } },
    reviews: [
      ["Silk and Amber", 5, "Everybody asks", "Three people asked me on the first day. My scarf still smells of it."],
      ["Silk and Amber", 5, "Warm and soft", "Perfect for winter. One spray is enough for me."],
      ["Night Oud", 5, "Deep and dry", "Not sweet at all. This is how oud should smell."],
      ["Night Oud", 4, "Strong", "Wait an hour, then it is beautiful. At the start it is a lot."],
      ["White Stone", 5, "Like a holiday", "It really smells of warm stones. I wear it to work."],
      ["Try Them All", 5, "The best way to start", "I tried one each day, and now I know mine: Quiet Jasmine."],
      ["Try Them All", 5, "A lovely present", "My sister was so happy. The small bottles are pretty."],
      ["Quiet Jasmine", 5, "Not too loud", "I love jasmine, but it is often too much. Not here."],
      ["Golden Hour", 5, "Sunny", "It makes me happy in the morning."],
      ["Golden Hour", 4, "Good for the evening too", "A bit sweet for the office, but I like it."],
      ["Rose Attar", 5, "Like my grandmother's", "One drop stays until the next day."],
      ["Honey Wood", 5, "My husband loves it", "And I love it on him."],
      ["Garden Smoke", 4, "Something different", "Not for everybody, and that is what I like."],
      ["Clear Day", 5, "For people who do not like perfume", "That is me. I am on my second bottle."]
    ],
    newReview: ["Cedar Walk", 5, "Quiet and good", "It smells like a forest after the rain, as they say."],
    messages: [
      ["A present for my father", "Hello, my father likes wood and does not like sweet scents. What would you take?"],
      ["Can you engrave the bottle?", "Salam, it is for a wedding. Is it possible to put two names on the bottle?"]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I send a perfume back?", "Yes, within seven days, if the box is still closed. That is why we have small bottles to try.", "returns"]
    ]
  }
};
