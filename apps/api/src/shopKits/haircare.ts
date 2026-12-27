import { splitHero } from "./heroes.js";
import { categories, closeUp, favourites, needs, newsletter, onSale, photo, promises, questions, reviews, story, toCategory, toCollection, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.6) => closeUp(id, x, y, zoom, "4:5");
const outside = "Only for the hair. Keep away from the eyes, and rinse with water if something gets in. Try a little first, and stop if your skin does not like it.";
const jar = closeUp("1734892495858-1b80d67a585c", 0.55, 0.5, 1.5, "4:5");
const oilInHands = photo("1515377905703-c4788e51af15");
const golden = photo("1786367242306-12419b93ecc2");

export const haircare: ShopKit = {
  type: "haircare",
  look: "warm",
  colours: { primary: "#44503f", secondary: "#a1622a" },
  tagline: "Good hair days, made simple",
  description: "Shampoo, oils, masks and brushes. For your kind of hair, in a few easy steps.",
  metaDescription: "Shampoo, hair oils, masks and brushes, sorted by hair type, with all ingredients and clear steps.",
  categories: [
    { key: "wash", name: "Wash", description: "Step one. Clean hair that does not feel dry.", image: photo("1655892810227-c0cffe1d9717") },
    { key: "oils", name: "Oils", description: "Step two. Two drops are enough.", image: photo("1608571423539-e951b9b3871e") },
    { key: "masks", name: "Masks and night care", description: "Once a week, for soft ends.", image: jar },
    { key: "brushes", name: "Brushes and combs", description: "The right tool, and nothing pulls.", image: photo("1669646100849-8c064be27dfd") }
  ],
  products: [
    { name: "Old Pharmacy Shampoo", category: "wash", price: 1950, images: [photo("1574670700790-fa314ab37787"), near("1574670700790-fa314ab37787", 0.5, 0.65)], short: "An old recipe with rosemary and honey.", text: "A mild shampoo in a brown glass bottle. The glass keeps the light away from the plants inside.\n\nIt foams less than you know it. That is normal, and your hair is still clean.", tags: ["shampoo", "glass"], answers: { "hair-type": ["Oily", "Straight"], "helps-with": ["Dull hair"], amount: "250 ml", "main-ingredients": "Rosemary: smells fresh and clean\nHoney: makes the hair feel soft", "how-to-use": "Make your hair wet.\nRub a little into the skin of your head, not into the ends.\nRinse well.", "use-after-opening": "12 months", warnings: `${outside} The bottle is glass, so hold it well in the shower.` } },
    { name: "Red and Yellow Pair", category: "wash", price: 3200, images: [photo("1771535626784-7de36a960c1a"), near("1771535626784-7de36a960c1a", 0.5, 0.6, 1.3)], short: "Shampoo in red, conditioner in yellow.", text: "Two large bottles for the whole family. You know which one is which, also without glasses.\n\nAs a pair they cost less than one by one.", tags: ["set", "family"], answers: { "hair-type": ["All hair types"], "helps-with": ["Dryness", "Tangles"], amount: "2 × 400 ml", "how-to-use": "Wash with the red bottle.\nPut the yellow one into the ends and wait for two minutes.\nRinse both well.", "use-after-opening": "12 months", warnings: outside } },
    { name: "Paddle Brush", category: "brushes", price: 1650, images: [near("1674566566071-1cee4f5263eb", 0.45, 0.33, 2)], short: "Wide and soft, for long hair.", text: "The base is soft like a small cushion, so it does not pull. Good before the shower and after it.\n\nClean it once a week with an old toothbrush.", tags: ["brush"], answers: { "hair-type": ["Straight", "Dry"], "helps-with": ["Tangles"], "how-to-use": "Start at the ends.\nGo up a little more each time.\nBrush from the top at last." } },
    { name: "Green Leaf Oil", category: "oils", price: 1850, images: [photo("1637524725461-bff1afdb946e"), near("1637524725461-bff1afdb946e", 0.5, 0.6, 1.4)], short: "Light, green and quick to wash out.", text: "An oil for people who think they do not like oils. It smells of herbs, and it is not heavy.\n\nUse it an hour before you wash your hair.", tags: ["oil", "herbs"], stock: 0, answers: { "hair-type": ["Fine", "Oily"], "helps-with": ["Dull hair"], amount: "50 ml", "main-ingredients": "Olive oil: makes the hair feel soft\nBasil: gives the green scent", "how-to-use": "Rub a few drops between your hands.\nMove them through the dry ends.\nWash your hair after one hour.", "use-after-opening": "6 months", warnings: outside } },
    { name: "Night Drops", category: "masks", price: 2250, images: [photo("1638609269267-f0128098a809"), near("1638609269267-f0128098a809", 0.45, 0.55)], short: "Put it in, go to sleep, wake up soft.", text: "A thin serum for the ends. It dries in a minute, so nothing gets on the pillow.\n\nUse it two or three nights a week.", tags: ["serum", "night"], answers: { "hair-type": ["Dry", "Coloured"], "helps-with": ["Split ends", "Dryness"], amount: "30 ml", "main-ingredients": "Squalane: makes the ends feel smooth\nVitamin E: keeps the serum fresh", "how-to-use": "Take five drops.\nPress them into the ends of your dry hair.\nDo not rinse.", "use-after-opening": "6 months", warnings: outside } },
    { name: "Stone Comb", category: "brushes", price: 1950, images: [photo("1658915389840-27005228620f"), near("1658915389840-27005228620f", 0.6, 0.65)], short: "Cool, smooth, and never electric.", text: "A comb made of green stone with wide teeth. It feels cool on the skin of your head, and your hair does not fly up.\n\nDo not let it fall. It is a stone.", tags: ["comb", "gift"], answers: { "hair-type": ["Curly", "All hair types"], "helps-with": ["Tangles", "Frizz"], "how-to-use": "Use it on dry or wet hair.\nMove it slowly from the front to the back." } },
    { name: "Sand Conditioner", category: "wash", price: 1850, images: [photo("1704307068094-c2c88c467014"), near("1704307068094-c2c88c467014", 0.5, 0.5)], short: "Two minutes, and the comb runs through.", text: "A light conditioner that closes the hair after washing. It makes long hair easy and short hair soft.\n\nPut it only into the lower half.", tags: ["conditioner", "everyday"], featured: true, answers: { "hair-type": ["Dry", "Curly", "Coloured"], "helps-with": ["Tangles", "Dryness"], amount: "250 ml", "main-ingredients": "Shea butter: makes the hair feel soft\nOat milk: feels calm", "how-to-use": "Press the water out of your clean hair.\nPut it into the ends and wait for two minutes.\nRinse with cool water.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Morning Light Shampoo"] },
    { name: "Cloud Conditioner", category: "wash", price: 1950, images: [photo("1597931752949-98c74b5b159f"), near("1597931752949-98c74b5b159f", 0.5, 0.65)], short: "Rich and white, for thick hair.", text: "More butter, more time, more softness. For hair that drinks everything you give it.\n\nIn winter you can leave a very small amount in your hair.", tags: ["conditioner", "winter"], answers: { "hair-type": ["Curly", "Dry"], "helps-with": ["Frizz", "Dryness"], amount: "300 ml", "main-ingredients": "Coconut oil: makes dry hair feel soft\nAloe: feels light and fresh", "how-to-use": "Put it into clean, wet hair.\nComb it through with your fingers.\nRinse after three minutes.", "use-after-opening": "12 months", warnings: outside } },
    { name: "Seven Herbs Oil", category: "oils", price: 2350, images: [photo("1611224596242-2326c5484b57"), near("1611224596242-2326c5484b57", 0.52, 0.65)], short: "Flowers and leaves, right in the bottle.", text: "You can see what is inside: petals, leaves and seeds that sleep in a golden oil. The longer it stands, the deeper the scent.\n\nWarm it in your hands and rub it slowly into the skin of your head.", tags: ["oil", "herbs"], featured: true, answers: { "hair-type": ["Dry", "Curly"], "helps-with": ["Dryness", "Dull hair"], amount: "100 ml", "main-ingredients": "Sesame oil: makes the hair feel soft\nMarigold and rose: give the scent", "how-to-use": "Warm a spoon of oil in your hands.\nRub it in slowly for five minutes.\nLeave it for an hour, or for the night.\nWash your hair twice.", "use-after-opening": "6 months", warnings: `${outside} Put an old towel on your pillow, because oil leaves marks.` }, goesWith: ["Stone Comb"] },
    { name: "Fresh Leaf Shampoo", category: "wash", price: 1750, images: [photo("1655892817271-c66841c2506e"), near("1655892817271-c66841c2506e", 0.5, 0.5, 1.4)], short: "For hair that is shiny again after a day.", text: "A clear shampoo with mint and green tea. It takes the oil away, and the hair feels light.\n\nMild enough for every second day.", tags: ["shampoo", "fresh"], featured: true, answers: { "hair-type": ["Oily", "Fine"], "helps-with": ["Dull hair"], amount: "300 ml", "main-ingredients": "Mint: feels cool and fresh\nGreen tea: makes the hair feel light", "how-to-use": "Make your hair wet.\nRub a little into the skin of your head.\nRinse well.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Paddle Brush"] },
    { name: "Round the Day Brush", category: "brushes", price: 1450, images: [photo("1669646100849-8c064be27dfd"), near("1669646100849-8c064be27dfd", 0.5, 0.45)], short: "Small, wooden, always in the bag.", text: "Dark wood and soft round tips. It is small enough for your bag, and strong enough for thick hair.", tags: ["brush", "wood"], featured: true, label: "New", answers: { "hair-type": ["All hair types"], "helps-with": ["Tangles"], "how-to-use": "Brush the ends first.\nThen go from the top to the bottom.\nKeep it dry, because it is wood." }, goesWith: ["Honey Hair Oil"] },
    { name: "Sunday Hair Mask", category: "masks", price: 2650, images: [jar, closeUp("1734892495858-1b80d67a585c", 0.52, 0.5, 3.6, "4:5")], short: "Ten slow minutes, once a week.", text: "A thick cream for the lower half of your hair. Put it in, take a book, and wash it out after ten minutes.\n\nOne jar is enough for about eight Sundays.", tags: ["mask", "winter"], featured: true, label: "New", answers: { "hair-type": ["Dry", "Curly", "Coloured"], "helps-with": ["Split ends", "Dryness"], amount: "200 ml", "main-ingredients": "Shea butter: makes dry ends feel soft\nHoney: gives a warm shine", "how-to-use": "Wash your hair and press the water out.\nPut the mask into the lower half.\nWait for ten minutes.\nRinse well with warm water.", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Honey Hair Oil", "Stone Comb"] },
    { name: "Evening Shine Oil", category: "oils", price: 2850, images: [photo("1722933375700-e297a7996265"), near("1722933375700-e297a7996265", 0.5, 0.5)], short: "A little gold before you go out.", text: "Three drops over your finished hair, and it takes the light. It smells of warm flowers.\n\nIt also helps before you use a hot brush.", tags: ["oil", "evening"], featured: true, label: "New", answers: { "hair-type": ["All hair types"], "helps-with": ["Dull hair", "Heat protection"], amount: "50 ml", "main-ingredients": "Camellia oil: gives shine\nVitamin E: keeps the oil fresh", "how-to-use": "Rub three drops between your hands.\nMove them over the lengths and ends.\nDo not put it at the roots.", "use-after-opening": "6 months", warnings: `${outside} Keep it away from fire.` }, goesWith: ["Round the Day Brush"] },
    { name: "Morning Light Shampoo", category: "wash", price: 1850, images: [photo("1655892810227-c0cffe1d9717"), near("1655892810227-c0cffe1d9717", 0.5, 0.55, 1.3)], short: "Mild, creamy, for every day.", text: "It cleans without taking everything away. After it the hair is soft, also without a conditioner.\n\nIt has very little perfume. You only smell clean hair.", tags: ["shampoo", "everyday"], featured: true, label: "New", answers: { "hair-type": ["All hair types"], "helps-with": ["Dryness"], amount: "300 ml", "main-ingredients": "Mild soap from coconut: cleans the hair\nPanthenol: makes it feel soft", "how-to-use": "Make your hair wet.\nRub a little between your hands, then into the skin of your head.\nRinse well with warm water.", "all-ingredients": "Aqua, Coco-Glucoside, Cocamidopropyl Betaine, Glycerin, Panthenol, Sodium Chloride, Citric Acid, Sodium Benzoate, Parfum", "use-after-opening": "12 months", warnings: outside }, goesWith: ["Sand Conditioner", "Sunday Hair Mask"] },
    { name: "Honey Hair Oil", category: "oils", price: 2450, images: [photo("1608571423539-e951b9b3871e"), near("1608571423539-e951b9b3871e", 0.5, 0.35)], short: "Two drops for soft ends.", text: "Our oil for every day. It is light, it smells a little of honey, and it does not make your hair look wet.\n\nPut it into damp hair, and let it dry in the air.", tags: ["oil", "everyday"], featured: true, label: "New", answers: { "hair-type": ["All hair types"], "helps-with": ["Frizz", "Dryness"], amount: "50 ml", "main-ingredients": "Argan oil: makes dry ends feel soft\nJojoba oil: feels light\nVitamin E: keeps the oil fresh", "how-to-use": "Warm two drops in your hands.\nMove them through the ends of damp hair.\nLet it dry. Do not rinse.", "all-ingredients": "Argania Spinosa Kernel Oil, Simmondsia Chinensis Seed Oil, Tocopherol, Parfum", "use-after-opening": "6 months", warnings: outside }, photoStory: [{ image: oilInHands, title: "Warm it first", text: "Two drops, rubbed between your hands. Warm oil goes into the hair, cold oil stays on top." }, { image: golden, title: "Then only the ends", text: "The ends are the oldest part of your hair. That is where the oil should go, never to the roots." }], goesWith: ["Morning Light Shampoo", "Round the Day Brush"] }
  ],
  collections: [
    { name: "Curly hair", slug: "curly-hair", description: "Rich care, wide combs, and no fight in the morning.", image: photo("1560264641-1b5191cc63e2"), products: ["Cloud Conditioner", "Sunday Hair Mask", "Honey Hair Oil", "Stone Comb", "Seven Herbs Oil"] },
    { name: "Dry hair", slug: "dry-hair", description: "Soft again, from the ends up.", image: photo("1605980766335-d3a41c7332a1"), products: ["Sunday Hair Mask", "Honey Hair Oil", "Sand Conditioner", "Night Drops", "Morning Light Shampoo"] },
    { name: "Fine and oily hair", slug: "fine-and-oily-hair", description: "Light things that do not make it flat.", image: photo("1556229165-8aa0ceaa93a7"), products: ["Fresh Leaf Shampoo", "Old Pharmacy Shampoo", "Green Leaf Oil", "Paddle Brush"] },
    { name: "Long hair", slug: "long-hair", description: "For everybody who has patience.", image: photo("1758315949140-1972ace0644e"), products: ["Paddle Brush", "Sand Conditioner", "Evening Shine Oil", "Night Drops", "Round the Day Brush"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1608571423539-e951b9b3871e"), width: 4106, height: 6268 },
        alt: "A brown bottle of hair oil on a wooden stand, with shadows of leaves behind it",
        focal: { x: 50, y: 32 },
        photo: "right",
        ground: "#ded8cb",
        eyebrow: "Shampoo, oils, masks and brushes",
        heading: "Your hair knows what it likes",
        description: "Choose your kind of hair, and we show you the few things that it needs.",
        button: ["Find your hair type", toPage("Find your hair type")],
        second: ["See the oils", toCategory("Oils")]
      },
      look
    ),
  home: [
    promises("dark", ["Sorted by hair type", "heart"], ["You know what is inside", "leaf"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    needs("What is your hair like?", "tall", ["Curly", toCollection("Curly hair"), photo("1560264641-1b5191cc63e2")], ["Dry", toCollection("Dry hair"), photo("1605980766335-d3a41c7332a1")], ["Fine or oily", toCollection("Fine and oily hair"), photo("1556229165-8aa0ceaa93a7")], ["Long", toCollection("Long hair"), photo("1758315949140-1972ace0644e")]),
    favourites("Good to start with", "Simple, and right for most hair"),
    story({ title: "Two drops, not ten", subtitle: "Our story", text: "Most of us use too much of everything. Hair does not need much. It needs the right thing, at the right place.\n\nThat is why every bottle tells you how many drops, and where they go.", image: oilInHands, button: "How to use an oil", link: toPage("How to use an oil"), tone: "dark" }),
    categories("Wash, care, brush"),
    onSale("For less, for a short time"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("Small tips for good hair", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Good hair days, made simple.", content: "We used to have eleven bottles in the shower. Now we have three.\n\nHair is simple, if you know what kind you have. So we sort everything by hair type, and we say for each product how much you need. It is less than you think.\n\nWe write down every ingredient, and we do not promise things that a shampoo cannot do.\n\nIf you lose a lot of hair, or if the skin of your head hurts, please ask a doctor. For everything else, write to us. A person answers, not a machine." },
    { title: "Find your hair type", slug: "find-your-hair-type", excerpt: "Wash it, let it dry in the air, and look.", content: "## The easy test\n\n- Wash your hair with a mild shampoo, and put nothing else into it.\n- Let it dry in the air. Do not brush it.\n- Now look at it, and touch it.\n\n## What you see\n\n- It makes rings or waves: your hair is curly. It likes rich care and wide combs.\n- It feels rough at the ends: your hair is dry. It likes masks and a little oil.\n- It shines at the roots after a day: your hair is oily. It likes light shampoos.\n- You can hardly feel one single hair: your hair is fine. Use very little of everything.\n\n## Good to know\n\n- You can be two types at once: oily at the roots and dry at the ends. Wash the top, care for the ends.\n- Colour and heat make hair dry. Give it a mask once a week." },
    { title: "How to use an oil", slug: "how-to-use-an-oil", excerpt: "Before the wash, after the wash, or for the night.", content: "## Before the wash\n\n- Warm a spoon of oil in your hands.\n- Rub it slowly into the skin of your head and the ends.\n- Wait for an hour, and wash your hair twice.\n\n## After the wash\n\n- Two drops into the ends of damp hair.\n- Never at the roots, or your hair looks wet.\n\n## For the night\n\n- Put it into the ends, and make a loose braid.\n- Put an old towel on your pillow.\n\n## Please note\n\n- Try a little first, if your skin gets red easily.\n- Oil and a hot iron do not belong together. Use it before a warm brush only if the product page says so." }
  ],
  faqs: [
    ["Which hair type do I have?", "The page \"Find your hair type\" has a small test. You only need to wash your hair.", "products"],
    ["How often should I wash my hair?", "Most hair is happy with two or three times a week. Oily hair may need every second day.", "products"],
    ["Can I use the products on coloured hair?", "Every product page says which hair it is made for. Look for \"Coloured\".", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Hair Care",
    soldOut: "Green Leaf Oil",
    sale: { name: "Wash week", percent: 20, collection: { name: "Wash week", slug: "wash-week", description: "Bottles for the shower, for less until Sunday.", image: photo("1597931752949-98c74b5b159f"), products: ["Old Pharmacy Shampoo", "Red and Yellow Pair", "Cloud Conditioner", "Paddle Brush", "Night Drops", "Stone Comb"] } },
    reviews: [
      ["Honey Hair Oil", 5, "Two drops, really", "I used too much at first. With two drops my hair is soft and not oily."],
      ["Honey Hair Oil", 5, "No more frizz", "I live by the sea, and my hair always went up. Not any more."],
      ["Honey Hair Oil", 4, "Lovely scent", "I wish the bottle was bigger."],
      ["Morning Light Shampoo", 5, "The whole family uses it", "Mild, and it does not smell too strong."],
      ["Morning Light Shampoo", 5, "Soft hair", "I do not need a conditioner any more."],
      ["Sunday Hair Mask", 5, "My Sunday", "Ten minutes with a book. My ends look much better."],
      ["Sunday Hair Mask", 4, "Rich", "For my fine hair it is a bit much, so I use very little."],
      ["Evening Shine Oil", 5, "It takes the light", "I use it before I go out. People ask me about it."],
      ["Round the Day Brush", 5, "It does not pull", "My daughter does not cry any more in the morning."],
      ["Fresh Leaf Shampoo", 5, "Light hair", "At last my hair is not flat after one day."],
      ["Seven Herbs Oil", 5, "Like my grandmother's", "She made one like this. The scent brought me back."],
      ["Sand Conditioner", 5, "Easy to comb", "I have very long hair, and now it takes two minutes."]
    ],
    newReview: ["Stone Comb", 5, "Cool and smooth", "It feels so good on the head. And no more flying hair."],
    messages: [
      ["Curly and oily, what now?", "Hello, my hair is curly but oily at the roots. Which shampoo should I take?"],
      ["Is the oil good for children?", "Salam, my daughter is six. Can I use the honey oil for her braids?"]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I send something back?", "Yes, within seven days, if it is still closed. For your safety we cannot take back open bottles.", "returns"]
    ]
  }
};
