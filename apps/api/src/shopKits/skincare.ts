import { splitHero } from "./heroes.js";
import { categories, closeUp, favourites, needs, newsletter, onSale, photo, promises, questions, reviews, story, toCollection, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.8) => closeUp(id, x, y, zoom, "4:5");
const texture = photo("1585945037805-5fd82c2e60b1");
const outside = "Only for the outside of the body. Keep away from the eyes. Try a little on your arm first, and stop if your skin does not like it.";

export const skincare: ShopKit = {
  type: "skincare",
  look: "soft",
  colours: { primary: "#2f4a3d", secondary: "#e7b79a" },
  tagline: "Simple care for real skin",
  description: "Cleansers, serums and creams that you understand. Few steps, clear words, soft skin.",
  metaDescription: "Cleansers, serums and creams with all ingredients, and with clear steps for how to use them.",
  categories: [
    { key: "cleansers", name: "Cleansers", description: "Step one. A clean face, without that tight feeling.", image: photo("1623143445418-40c192fa3d11") },
    { key: "serums", name: "Serums", description: "Step two. A few drops for what your skin needs.", image: photo("1576426863848-c21f53c60b19") },
    { key: "creams", name: "Creams", description: "Step three. Keeps the water in your skin.", image: photo("1763503839418-2b45c3d7a3c3") },
    { key: "body", name: "Sun and body", description: "Step four. For the sun, the hands and everything below the neck.", image: photo("1647492989217-afaf693e19b8") }
  ],
  products: [
    { name: "Red Berry Body Wash", category: "body", price: 1450, images: [photo("1649005203762-8bbd673468dc"), near("1649005203762-8bbd673468dc", 0.6, 0.6)], short: "A soft foam that smells of summer.", text: "A creamy wash for the whole body. It foams a little, cleans well and does not leave the skin dry.\n\nThe scent is light and goes away after a while.", tags: ["body", "wash"], answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness"], amount: "200 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Glycerin: holds water in the skin\nRaspberry extract: gives the fresh scent", "how-to-use": "Put a little on wet skin.\nWash with your hands or a soft cloth.\nRinse with warm water.", "use-after-opening": "12 months", warnings: outside } },
    { name: "Cooling Eye Stick", category: "creams", price: 1950, images: [photo("1616750819801-4311f2c43890")], short: "Cold metal for tired eyes.", text: "A thin gel in a stick with a metal ball. Roll it under your eyes in the morning, and you look more awake.\n\nKeep it in the fridge, and it feels even better.", tags: ["eyes", "gel"], answers: { "skin-type": ["All skin types"], "helps-with": ["Dull skin"], amount: "15 ml", "when-to-use": ["Morning"], "main-ingredients": "Caffeine: makes the skin look fresh\nAloe: feels cool and light", "how-to-use": "Roll it gently under both eyes.\nPat with one finger until it is dry.", "use-after-opening": "6 months", warnings: "Do not put it into the eyes." } },
    { name: "Overnight Lip Balm", category: "creams", price: 1250, images: [photo("1768235146463-328c98e7234d"), near("1768235146463-328c98e7234d", 0.5, 0.47)], short: "A thick balm for the night.", text: "A rich balm that stays on your lips until the morning. Good for winter, for flights and after a day in the sun.\n\nOne small spoon is enough for many nights.", tags: ["lips", "winter"], answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness"], amount: "15 g", "when-to-use": ["Evening"], "main-ingredients": "Shea butter: makes the lips soft\nBeeswax: keeps the balm in place", "how-to-use": "Put a thick layer on clean lips.\nLeave it on for the night.", "use-after-opening": "12 months" } },
    { name: "Soft Hand Cream", category: "body", price: 1350, images: [photo("1714479140002-62d1824fffb5"), near("1714479140002-62d1824fffb5", 0.3, 0.4)], short: "Dry in a minute, soft for hours.", text: "A light hand cream that does not leave marks on your phone. It fits into every bag.\n\nUse it after washing your hands, as often as you like.", tags: ["hands", "winter"], featured: true, answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness"], amount: "50 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Almond oil: makes the hands soft\nGlycerin: holds water in the skin", "how-to-use": "Take a little, the size of a pea.\nRub it in, also around the nails.", "use-after-opening": "12 months", warnings: "Contains almond oil. Do not use it if you are allergic to nuts." }, goesWith: ["Overnight Lip Balm"] },
    { name: "Morning and Evening Set", category: "serums", price: 5900, images: [photo("1613803745799-ba6c10aace85"), near("1613803745799-ba6c10aace85", 0.6, 0.55, 1.4)], short: "One serum, one cream. That is all you need to begin.", text: "Our small set for people who are new to this. The serum goes first, the cream goes on top.\n\nIt costs less than the two products alone.", tags: ["set", "gift"], stock: 9, answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness", "Dull skin"], amount: "30 ml and 50 ml", "when-to-use": ["Morning", "Evening"], "how-to-use": "Clean and dry your face.\nPress three drops of serum into the skin.\nWait a minute, then put the cream on top.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Rose Cleansing Milk"] },
    { name: "Rose Clay Mask", category: "cleansers", price: 1850, images: [photo("1765964492963-b0aa8c172431"), near("1765964492963-b0aa8c172431", 0.65, 0.6, 1.4)], short: "Ten quiet minutes, once a week.", text: "Fine pink clay that takes away what a normal wash leaves behind. The skin feels smooth and looks less shiny.\n\nDo not let it dry completely. When the edges get light, wash it off.", tags: ["mask", "clay"], answers: { "skin-type": ["Oily", "Combination", "Normal"], "helps-with": ["Shine", "Large pores"], amount: "100 g", "when-to-use": ["Evening"], "main-ingredients": "Pink clay: takes up oil\nRose water: smells soft and feels fresh", "how-to-use": "Put a thin layer on a clean face, not around the eyes.\nWait for ten minutes.\nWash it off with warm water and a cloth.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Clear Water Serum", "Cloud Cream"] },
    { name: "Light Skin Tint", category: "creams", price: 2650, colors: [["Fair", "#f3dcc7"], ["Light", "#e8c4a2"], ["Medium", "#cf9d75"], ["Tan", "#a9744e"]], images: [photo("1601049505392-eebe867c4329"), near("1601049505392-eebe867c4329", 0.55, 0.35, 1.6)], short: "Your skin, only more even.", text: "A thin fluid with a little colour. It makes the skin look even, and you still see that it is skin.\n\nFour shades. If you are between two, take the lighter one.", tags: ["make-up", "everyday"], featured: true, answers: { "skin-type": ["All skin types"], "helps-with": ["Uneven tone"], amount: "30 ml", "when-to-use": ["Morning"], "main-ingredients": "Mineral colours: make the skin look even\nSqualane: feels light", "how-to-use": "Shake it.\nPut a few drops on your fingers and spread them from the middle to the outside.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Daily Sun Cream"] },
    { name: "Golden Face Oil", category: "serums", price: 2950, images: [photo("1741896135512-084b251887f7"), near("1741896135512-084b251887f7", 0.5, 0.45, 1.5)], short: "Five drops for dry days.", text: "A dry oil that goes into the skin and does not stay on top. Mix it with your cream, or press it in alone at night.\n\nIt is also good for the ends of your hair.", tags: ["oil", "winter"], featured: true, answers: { "skin-type": ["Dry", "Normal"], "helps-with": ["Dryness", "Dull skin"], amount: "30 ml", "when-to-use": ["Evening"], "main-ingredients": "Rosehip oil: makes the skin feel soft\nVitamin E: keeps the oil fresh", "how-to-use": "Warm five drops in your hands.\nPress them into the skin. Do not rub.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Cloud Cream"] },
    { name: "Gentle Gel Cleanser", category: "cleansers", price: 1650, images: [photo("1711779187543-78c33ee515c0"), near("1711779187543-78c33ee515c0", 0.52, 0.5, 1.5)], short: "Clean, clear, and nothing extra.", text: "A clear gel that takes away oil, dust and sun cream. It has no perfume, so it is good for skin that gets red easily.\n\nUse it with lukewarm water, never hot.", tags: ["wash", "no perfume"], featured: true, answers: { "skin-type": ["Oily", "Combination", "Sensitive"], "helps-with": ["Shine"], amount: "150 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Mild soap from coconut: cleans the skin\nPanthenol: feels calm", "how-to-use": "Make your face wet.\nRub a little gel between your hands and move it over the face.\nRinse, and pat dry with a clean towel.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Clear Water Serum", "Cloud Cream"] },
    { name: "Blue Night Booster", category: "serums", price: 3450, images: [photo("1763986668655-413d55a24f6a")], short: "A light gel serum for the evening.", text: "It feels like water and is gone in a second. In the morning the skin feels smooth and full.\n\nUse a sun cream the next day. We always say that, and we mean it.", tags: ["night", "gel"], stock: 0, answers: { "skin-type": ["Normal", "Combination", "Oily"], "helps-with": ["Fine lines", "Uneven tone"], amount: "30 ml", "when-to-use": ["Evening"], "main-ingredients": "Niacinamide: makes the skin look even\nHyaluronic acid: holds water in the skin", "how-to-use": "Clean and dry your face.\nPress three drops into the skin.\nWait a minute, then use your cream.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Cloud Cream"] },
    { name: "Calm Drops", category: "serums", price: 2450, images: [photo("1576426863848-c21f53c60b19"), near("1576426863848-c21f53c60b19", 0.25, 0.5, 1.7)], short: "For skin that gets red easily.", text: "A milky serum with very few ingredients and no perfume. It feels soft and quiet, also on days when nothing else does.\n\nStart with every second evening.", tags: ["no perfume", "simple"], featured: true, answers: { "skin-type": ["Sensitive", "Dry"], "helps-with": ["Dryness"], amount: "30 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Oat extract: feels calm on the skin\nGlycerin: holds water in the skin", "how-to-use": "Clean and dry your face.\nPress three drops into the skin.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Gentle Gel Cleanser", "Cloud Cream"] },
    { name: "Daily Sun Cream", category: "body", price: 2250, images: [photo("1647492989217-afaf693e19b8"), near("1647492989217-afaf693e19b8", 0.52, 0.5, 1.5)], short: "The most important tube in your bathroom.", text: "A light sun cream for every day, also in winter and behind a window. It does not leave a white layer.\n\nPut it on again every two hours when you are outside.", tags: ["sun", "everyday"], featured: true, answers: { "skin-type": ["All skin types"], "helps-with": ["Sun protection"], amount: "50 ml", "when-to-use": ["Morning"], "main-ingredients": "Zinc oxide: turns the sun away\nAloe: feels light and cool", "how-to-use": "Use it as the last step in the morning.\nTake two fingers full for the face and the neck.\nPut it on again after swimming.", "use-after-opening": "12 months", warnings: "Too much sun is not good, also with sun cream. Keep small children out of strong sun." }, goesWith: ["Light Skin Tint", "Soft Hand Cream"] },
    { name: "Clear Water Serum", category: "serums", price: 2350, images: [photo("1710410815589-dd83514104d0"), near("1710410815589-dd83514104d0", 0.5, 0.6, 1.5)], short: "A glass of water for your face.", text: "A clear serum that you can use with everything. It fills thirsty skin with water, and it is dry before you have closed the bottle.\n\nPut it on skin that is still a little wet.", tags: ["everyday", "simple"], featured: true, label: "New", answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness", "Fine lines"], amount: "30 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Hyaluronic acid: holds water in the skin\nPanthenol: feels calm", "how-to-use": "Clean your face, and leave it a little wet.\nPress three drops into the skin.\nPut your cream on top.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Cloud Cream", "Daily Sun Cream"] },
    { name: "Rose Cleansing Milk", category: "cleansers", price: 1750, images: [photo("1623143445418-40c192fa3d11"), near("1623143445418-40c192fa3d11", 0.5, 0.55, 1.5)], short: "Takes the day off, also the make-up.", text: "A soft milk for dry skin. It takes away make-up and sun cream, and leaves the skin as soft as before.\n\nYou can use it with water, or only with a cotton pad.", tags: ["wash", "make-up"], featured: true, label: "New", answers: { "skin-type": ["Dry", "Normal", "Sensitive"], "helps-with": ["Dryness"], amount: "120 ml", "when-to-use": ["Evening"], "main-ingredients": "Rose water: smells soft and feels fresh\nSunflower oil: takes away make-up", "how-to-use": "Rub it over the dry face with your fingers.\nAdd a little water and rub again.\nRinse, or wipe with a wet cloth.", "use-after-opening": "6 months", warnings: outside }, goesWith: ["Calm Drops", "Cloud Cream"] },
    { name: "Vitamin C Drops", category: "serums", price: 2850, images: [photo("1713768704571-6aeb0d0e5105"), near("1713768704571-6aeb0d0e5105", 0.52, 0.65, 1.5)], short: "Morning light in a brown bottle.", text: "A thin serum that makes tired skin look bright. The brown glass keeps the light away, so it stays fresh.\n\nIt may tingle a little in the first week. Start with every second morning.", tags: ["glow", "morning"], featured: true, label: "New", answers: { "skin-type": ["Normal", "Combination", "Oily"], "helps-with": ["Dull skin", "Uneven tone"], amount: "30 ml", "when-to-use": ["Morning"], "main-ingredients": "Vitamin C: makes the skin look brighter\nOrange peel: gives a light scent", "how-to-use": "Clean and dry your face.\nPress three drops into the skin.\nWait a minute, then use your cream and a sun cream.", "use-after-opening": "3 months", warnings: outside }, goesWith: ["Daily Sun Cream", "Cloud Cream"] },
    { name: "Cloud Cream", category: "creams", price: 2750, images: [photo("1763503839418-2b45c3d7a3c3"), photo("1763503834047-ac85c4105c0b"), texture], short: "Light as air, soft until the evening.", text: "For every day, and for every skin. A whipped cream that melts on the skin and leaves no shine.\n\nOne jar is enough for about two months.", tags: ["everyday", "cream"], featured: true, label: "New", answers: { "skin-type": ["All skin types"], "helps-with": ["Dryness"], amount: "50 ml", "when-to-use": ["Morning", "Evening"], "main-ingredients": "Shea butter: makes the skin feel soft\nHyaluronic acid: holds water in the skin\nVitamin E: keeps the cream fresh", "how-to-use": "Take a little, the size of a hazelnut.\nWarm it between your fingers.\nPress it into the face and the neck.", "all-ingredients": "Aqua, Glycerin, Butyrospermum Parkii Butter, Caprylic/Capric Triglyceride, Cetearyl Alcohol, Sodium Hyaluronate, Tocopherol, Phenoxyethanol", "use-after-opening": "12 months", warnings: outside }, photoStory: [{ image: near("1585945037805-5fd82c2e60b1", 0.5, 0.5, 1.2), title: "Whipped, not heavy", text: "We asked for a cream that feels like nothing after a minute. This is it: soft on top, light below." }, { image: near("1748543668676-ea8241cb3886", 0.5, 0.5, 1.1), title: "You know what is inside", text: "Every ingredient is on this page, also the small ones. If you do not know a word, ask us." }], goesWith: ["Clear Water Serum", "Gentle Gel Cleanser"] }
  ],
  collections: [
    { name: "For dry skin", slug: "for-dry-skin", description: "Rich, soft and calm. For skin that feels tight.", image: photo("1660911582546-2897e25c3b26"), products: ["Cloud Cream", "Rose Cleansing Milk", "Golden Face Oil", "Clear Water Serum", "Calm Drops", "Overnight Lip Balm"] },
    { name: "For shiny skin", slug: "for-shiny-skin", description: "Light gels that do not leave a layer.", image: photo("1670201203116-26644750a726"), products: ["Gentle Gel Cleanser", "Rose Clay Mask", "Clear Water Serum", "Blue Night Booster", "Daily Sun Cream"] },
    { name: "For tired skin", slug: "for-tired-skin", description: "Brighter mornings, one drop at a time.", image: photo("1655026392641-bf283a5f12d4"), products: ["Vitamin C Drops", "Cooling Eye Stick", "Golden Face Oil", "Morning and Evening Set"] },
    { name: "For skin that gets red", slug: "for-sensitive-skin", description: "Few ingredients and no perfume.", image: photo("1693004927824-f2623bbedc8b"), products: ["Calm Drops", "Gentle Gel Cleanser", "Cloud Cream", "Daily Sun Cream"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1728727217834-b190862837a3"), width: 6720, height: 4480 },
        alt: "A smiling woman puts cream on her cheek",
        focal: { x: 46, y: 45 },
        photo: "right",
        ratio: "40_60",
        ground: "#f3e4d9",
        eyebrow: "Simple care for real skin",
        heading: "Good skin does not need ten steps",
        description: "Clean, care, protect. Three small steps, and you know what is inside every one of them.",
        button: ["Start with a cream", toCollection("For dry skin")],
        second: ["Find your skin type", toPage("Find your skin type")]
      },
      look
    ),
  home: [
    promises("light", ["You know what is inside", "leaf"], ["Clear steps on every page", "heart"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    needs(
      "What does your skin need?",
      "round",
      ["Dry skin", toCollection("For dry skin"), near("1660911582546-2897e25c3b26", 0.5, 0.45, 1)],
      ["Shiny skin", toCollection("For shiny skin"), near("1670201203116-26644750a726", 0.45, 0.4, 1)],
      ["Tired skin", toCollection("For tired skin"), near("1655026392641-bf283a5f12d4", 0.5, 0.4, 1)],
      ["Skin that gets red", toCollection("For skin that gets red", "for-sensitive-skin"), near("1693004927824-f2623bbedc8b", 0.5, 0.4, 1)]
    ),
    favourites("Good to start with", "Simple, and right for most people"),
    story({ title: "You know what is inside", subtitle: "Our promise", text: "We write down every ingredient, and we say in plain words what it does. No secret formula and no big promises.\n\nSkin care is not a miracle. It is a small, good habit.", image: photo("1748543668676-ea8241cb3886"), button: "Read more about us", link: toPage("About us"), side: "left" }),
    categories("Your routine, step by step"),
    onSale("For less, for a short time"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("Small tips for good skin", "One short email from time to time. No more.")
  ],
  pages: [
    {
      title: "About us",
      slug: "about-us",
      excerpt: "Simple care for real skin.",
      content: "Most of us have a shelf full of bottles and use two of them. We want to make the two that you use.\n\nWe write down every ingredient, and we say in plain words what it does. No secret formula and no big promises.\n\nSkin care is not medicine. If your skin hurts, itches or does not get better, please ask a doctor.\n\nAnd if you are not sure where to start, write to us. A person answers, not a machine."
    },
    {
      title: "Find your skin type",
      slug: "find-your-skin-type",
      excerpt: "Wash your face, wait for an hour, and look in the mirror.",
      content: "## The easy test\n\n- Wash your face with a mild cleanser, and put nothing on it.\n- Wait for one hour.\n- Look in the mirror, and touch your forehead, your nose and your cheeks.\n\n## What you see\n\n- It feels tight, or you see small flakes: your skin is dry.\n- It shines everywhere: your skin is oily.\n- Only the forehead and the nose shine: your skin is combination.\n- Nothing special: your skin is normal. Lucky you.\n- It gets red or it stings easily: your skin is sensitive. This can come together with any of the others.\n\n## Good to know\n\n- Skin changes. In winter it is often drier than in summer.\n- When you try something new, take one product at a time. Then you know what helped."
    },
    {
      title: "Your routine",
      slug: "your-routine",
      excerpt: "Three steps in the morning, three in the evening.",
      content: "## In the morning\n\n- Clean: only water, or a mild gel.\n- Care: a few drops of a serum.\n- Protect: a sun cream, every day.\n\n## In the evening\n\n- Clean: take off the sun cream and the make-up.\n- Care: the same serum, or another one for the night.\n- Cream: a little is enough.\n\n## Three rules\n\n- From thin to thick. The serum goes first, the cream goes on top.\n- Give it time. Use a new product for a few weeks before you decide.\n- Less is more. If your skin is not happy, go back to a mild wash and one cream."
    }
  ],
  faqs: [
    ["Where do I start?", "With a mild cleanser and one cream. After two weeks you can add a serum, if you like.", "products"],
    ["What is my skin type?", "The page \"Find your skin type\" has a small test. You need a mirror and one hour.", "products"],
    ["Can I use the products if I am pregnant?", "Please show the list of ingredients to your doctor first. You find it on every product page.", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Skin Care",
    soldOut: "Blue Night Booster",
    sale: { name: "Soft week", percent: 20, collection: { name: "Soft week", slug: "soft-week", description: "Six small helpers for less, until the end of the week.", image: photo("1711779187546-8fa1d456fa10"), products: ["Red Berry Body Wash", "Soft Hand Cream", "Overnight Lip Balm", "Rose Clay Mask", "Cooling Eye Stick", "Golden Face Oil"] } },
    reviews: [
      ["Cloud Cream", 5, "My skin is so soft", "I have used it for a month now, every morning. No shine at all."],
      ["Cloud Cream", 5, "Light and rich at the same time", "I do not know how they do it. The jar lasts long."],
      ["Cloud Cream", 4, "Very good for summer", "In winter I mix it with the oil. Together they are perfect."],
      ["Vitamin C Drops", 5, "People ask what I did", "My face looks more awake. It tingled in the first week, as they said."],
      ["Vitamin C Drops", 4, "Good, but keep it cool", "I keep it in the fridge. The scent of orange is lovely."],
      ["Rose Cleansing Milk", 5, "Takes off everything", "Even my waterproof mascara. And it smells like roses."],
      ["Clear Water Serum", 5, "I use it with everything", "Under make-up, under cream, after the sun. Never sticky."],
      ["Clear Water Serum", 5, "Simple and good", "Two bottles later, I am still happy."],
      ["Daily Sun Cream", 5, "No white face", "At last a sun cream that does not make me look like a ghost."],
      ["Daily Sun Cream", 4, "Nice and light", "I wish there was a bigger tube for the beach."],
      ["Calm Drops", 5, "The only one my skin likes", "I get red from almost everything. Not from this one."],
      ["Gentle Gel Cleanser", 5, "Clean, not dry", "No perfume, no tight feeling. Exactly what I wanted."],
      ["Golden Face Oil", 5, "My winter saver", "Five drops, really. More is too much."],
      ["Light Skin Tint", 4, "Looks like my own skin", "I took Light, and it fits. Helpful that they said to go lighter."],
      ["Soft Hand Cream", 5, "In every bag I own", "It is dry in a minute. My mother took my first one."]
    ],
    newReview: ["Rose Clay Mask", 5, "My Sunday evening", "Ten minutes of silence, and smooth skin after it."],
    messages: [
      ["Which serum for me?", "Hello, my skin is oily on the forehead and dry on the cheeks. Which serum should I take?"],
      ["Is the sun cream good for children?", "Salam, my son is four years old. Can he use the daily sun cream too?"]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I send something back?", "Yes, within seven days, if it is still closed. For your safety we cannot take back open products.", "returns"]
    ]
  }
};
