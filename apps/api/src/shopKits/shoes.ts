import { splitHero } from "./heroes.js";
import { categories, closeUp, collections, needs, newest, newsletter, onSale, photo, promises, questions, reviews, story, toCategory, toCollection, toPage } from "./parts.js";
import type { KitCategory, ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.8) => closeUp(id, x, y, zoom, "1:1");
const all = ["36", "37", "38", "39", "40", "41", "42", "43", "44"];
const women = ["36", "37", "38", "39", "40", "41"];
const men = ["40", "41", "42", "43", "44"];
const sizeChart: KitCategory["sizeChart"] = {
  unit: "cm",
  note: "Stand on paper, and measure from the heel to the longest toe. Between two sizes, take the larger one.",
  columns: ["Foot length", "UK", "US"],
  rows: [["36", "22.8", "3.5", "5.5"], ["37", "23.5", "4", "6"], ["38", "24.1", "5", "7"], ["39", "24.8", "6", "8"], ["40", "25.4", "6.5", "8.5"], ["41", "26", "7.5", "9"], ["42", "26.7", "8", "9.5"], ["43", "27.3", "9", "10"], ["44", "28", "9.5", "11"]]
};
const leatherCare = ["Wipe with a damp cloth", "Use leather cream", "Keep dry"];
const strap = { black: photo("1789110519274-5613cdc02fb2"), silver: photo("1789110519282-744f4955e1ba"), gold: photo("1789110519321-f598dd52c7fd") };

export const shoes: ShopKit = {
  type: "shoes",
  look: "bold",
  colours: { primary: "#0a0a0a", secondary: "#ff5a1f" },
  tagline: "Shoes and bags for every step",
  description: "Sneakers, boots, heels and bags. Clear sizes, honest words, good leather.",
  metaDescription: "Sneakers, boots, heels, loafers and bags, with a size chart and clear words about how each pair fits.",
  categories: [
    { key: "sneakers", name: "Sneakers", description: "Light, soft and ready for a long day.", image: photo("1586556694812-fdae68467216"), sizeChart },
    { key: "boots", name: "Boots", description: "Strong leather for cold and wet streets.", image: photo("1638609348722-aa2a3a67db26"), sizeChart },
    { key: "heels", name: "Heels and sandals", description: "From flat slides to the big evening.", image: photo("1590099033615-be195f8d575c"), sizeChart },
    { key: "loafers", name: "Loafers", description: "Slip in and go.", image: photo("1678784973551-f38208de2529"), sizeChart },
    { key: "bags", name: "Bags", description: "Totes, day bags and wallets that go with everything.", image: photo("1624687943971-e86af76d57de") }
  ],
  products: [
    { name: "Old School Backpack", category: "bags", price: 12900, images: [photo("1549943872-f7ff0b2b51be"), near("1549943872-f7ff0b2b51be", 0.5, 0.35)], short: "Dark leather with two front pockets.", text: "A backpack with a flap and two belts. The leather is thick and gets softer with every trip.\n\nThe straps are wide, so it does not cut into the shoulders.", tags: ["leather", "travel"], answers: { material: "Leather", measurements: "40 × 30 × 14 cm", "fits-inside": "A 14 inch laptop, a book, a bottle and a jacket", care: leatherCare } },
    { name: "Soft Moccasins", category: "loafers", price: 6400, sizes: women, images: [photo("1654945419086-bcb1c1e1b875"), near("1654945419086-bcb1c1e1b875", 0.4, 0.45)], short: "Like a slipper, but for the street.", text: "One soft piece of suede with a small bow. The sole bends with your foot.\n\nGood for the car, for travel and for long days inside.", tags: ["suede", "flat"], answers: { material: "Suede", fit: "True to size", heel: "1 cm", sole: "Rubber", care: ["Keep dry", "Do not machine wash"] } },
    { name: "Fold Wallet", category: "bags", price: 2900, images: [photo("1627123424574-724758594e93"), near("1627123424574-724758594e93", 0.5, 0.45)], short: "Slim, brown and good for years.", text: "Two parts for notes and six for cards. It stays thin, also when it is full.\n\nA good present, because it always fits.", tags: ["leather", "gift"], answers: { material: "Leather", measurements: "11 × 9 × 1.5 cm", "fits-inside": "Six cards, notes and a few coins", care: leatherCare } },
    { name: "Black Bowling Bag", category: "bags", price: 9400, images: [photo("1705909237050-7a7625b47fac"), near("1705909237050-7a7625b47fac", 0.45, 0.55)], short: "Two belts, two handles, a lot of room.", text: "A firm bag that keeps its shape when you put it down. The zip opens wide, so you find your keys.\n\nWear it by hand or over the shoulder.", tags: ["leather", "black"], answers: { material: "Vegan leather", measurements: "32 × 22 × 16 cm", "fits-inside": "Phone, wallet, make-up and a small bottle", care: ["Wipe with a damp cloth"] } },
    { name: "Side Zip Boots", category: "boots", price: 9900, sizes: women, images: [photo("1605732440685-d0654d81aa30"), near("1605732440685-d0654d81aa30", 0.4, 0.45)], short: "Clean, black, and on in two seconds.", text: "A plain ankle boot with a zip on the side. It fits below wide trousers and next to a dress.\n\nThe inside is soft, so you can walk all day.", tags: ["leather", "black"], answers: { material: "Leather", fit: "True to size", heel: "3 cm", sole: "Rubber", care: leatherCare } },
    { name: "Candy Mules", category: "heels", price: 4900, sizes: ["36", "37", "38", "39", "40"], images: [photo("1585488434451-7ee645d0574b"), near("1585488434451-7ee645d0574b", 0.5, 0.75)], short: "One wide strap and a round heel.", text: "Slip in, and the day has a colour. The heel is wide, so you stand well in it.\n\nEach pair is made in two colours.", tags: ["summer", "colour"], answers: { material: "Vegan leather", fit: "Runs small, take one size up", heel: "5 cm", sole: "Rubber", care: ["Wipe with a damp cloth"] } },
    { name: "Honey Ankle Boots", category: "boots", price: 8900, sizes: women, images: [photo("1605733160314-4fc7dac4bb16"), near("1605733160314-4fc7dac4bb16", 0.7, 0.5)], short: "Warm suede with small buttons.", text: "A low boot in the colour of honey. The sole is thick, so cold streets stay outside.\n\nBrush the suede when it is dry, and it looks new again.", tags: ["suede", "winter"], answers: { material: "Suede", fit: "True to size", heel: "2.5 cm", sole: "Rubber", care: ["Keep dry"] } },
    { name: "Weekend Bag", category: "bags", price: 16900, images: [photo("1479219136056-56bb6495a005"), near("1479219136056-56bb6495a005", 0.5, 0.55, 1.5)], short: "Two nights away, one bag.", text: "Thick red-brown leather with pockets on the outside. It fits below the seat in most trains and buses.\n\nThe long strap can be taken off.", tags: ["leather", "travel"], featured: true, stock: 4, answers: { material: "Leather", measurements: "50 × 28 × 24 cm", "fits-inside": "Clothes for two nights, a pair of shoes and a wash bag", care: leatherCare }, goesWith: ["Fold Wallet"] },
    { name: "Polished Loafers", category: "loafers", price: 11900, sizes: men, images: [photo("1616406432452-07bc5938759d"), near("1616406432452-07bc5938759d", 0.45, 0.45)], short: "Hand-polished, with a small golden bit.", text: "A loafer for the suit and for good jeans. The colour goes from light to dark, so no pair is like the other.\n\nPut shoe trees inside, and the leather stays smooth.", tags: ["leather", "formal"], featured: true, answers: { material: "Leather", fit: "Runs large, take one size down", heel: "2.5 cm", sole: "Leather", care: leatherCare }, goesWith: ["Fold Wallet"] },
    { name: "Black Lace Boots", category: "boots", price: 12400, sizes: men, images: [photo("1608256246200-53e635b5b65f"), near("1608256246200-53e635b5b65f", 0.45, 0.5)], short: "The one pair that goes with everything.", text: "A classic boot with seven holes and a round toe. Good for the office, better after a year.\n\nThe tongue is closed at the side, so rain stays out.", tags: ["leather", "black"], stock: 0, answers: { material: "Leather", fit: "True to size", heel: "3 cm", sole: "Rubber", care: leatherCare } },
    { name: "Yellow Day Bag", category: "bags", price: 7900, images: [photo("1640901555383-7335ec5a6476"), near("1640901555383-7335ec5a6476", 0.5, 0.55)], short: "A little sun for grey days.", text: "A small, firm bag with one handle. Black clothes and this bag: done.\n\nInside is a pocket with a zip for the small things.", tags: ["colour", "small"], featured: true, answers: { material: "Vegan leather", measurements: "24 × 20 × 10 cm", "fits-inside": "Phone, wallet, keys and sunglasses", care: ["Wipe with a damp cloth"] } },
    { name: "Little Bow Heels", category: "heels", price: 6900, sizes: ["36", "37", "38", "39", "40"], images: [photo("1590099033615-be195f8d575c"), near("1590099033615-be195f8d575c", 0.5, 0.6)], short: "A thin strap, a small bow, a high heel.", text: "A light pink sandal for weddings and long dinners. The strap holds the foot, so you can also dance in it.\n\nWear them at home for an hour first.", tags: ["evening", "wedding"], featured: true, answers: { material: "Suede", fit: "True to size", heel: "9 cm", sole: "Rubber", care: ["Keep dry"] }, goesWith: ["Small Satchel"] },
    { name: "Small Satchel", category: "bags", price: 6900, images: [photo("1605733513597-a8f8341084e6"), near("1605733513597-a8f8341084e6", 0.5, 0.55)], short: "School bag shape, grown-up colour.", text: "A small satchel with two belts. Behind the belts are magnets, so it opens with one hand.\n\nThe long strap can be made shorter.", tags: ["small", "everyday"], answers: { material: "Vegan leather", measurements: "26 × 20 × 9 cm", "fits-inside": "Phone, wallet, a small book and keys", care: ["Wipe with a damp cloth"] } },
    { name: "White Court Sneakers", category: "sneakers", price: 7900, sizes: all, images: [photo("1586556694812-fdae68467216"), photo("1636262900147-fb56689b61c5")], short: "White, low and without any noise.", text: "No letters, no stripes, only good leather. They go with a suit and with shorts.\n\nThe inner sole can be taken out and washed.", tags: ["white", "everyday"], featured: true, answers: { material: "Leather", fit: "True to size", heel: "3 cm", sole: "Rubber", care: ["Wipe with a damp cloth", "Do not machine wash"] }, goesWith: ["Leather Tote"] },
    { name: "Brogue Boots", category: "boots", price: 14900, sizes: men, images: [photo("1638609348722-aa2a3a67db26"), near("1638609348722-aa2a3a67db26", 0.7, 0.65)], short: "Small holes, big character.", text: "A boot in warm brown with the pattern of an old dancing shoe. The sole is sewn on, so a shoemaker can change it.\n\nGive them a rest every second day, and they will thank you.", tags: ["leather", "winter"], featured: true, label: "New", answers: { material: "Leather", fit: "Runs large, take one size down", heel: "3 cm", sole: "Rubber", care: leatherCare }, photoStory: [{ image: near("1638609348722-aa2a3a67db26", 0.75, 0.65, 2.6), title: "Punched by hand", text: "Every hole of the pattern is made one by one. Look closely, and you see that no two shoes are the same." }, { image: photo("1563433337461-5b65f0834f3a"), title: "Leather that lives", text: "Lines and small marks are not mistakes. They show that it is real, and they get more beautiful with time." }], goesWith: ["Weekend Bag", "Fold Wallet"] },
    { name: "Evening Strap Heels", category: "heels", price: 6400, sizes: ["36", "37", "38", "39", "40"], colors: [["Gold", "#c9a86a", strap.gold], ["Silver", "#c3c6cb", strap.silver], ["Black", "#16161a", strap.black]], stock: 4, images: [strap.gold, strap.silver, strap.black], short: "Three thin lines, and nothing more.", text: "A sandal that is almost not there. The zip at the back makes it quick, the strap at the ankle makes it safe.\n\nThree colours for three kinds of evening.", tags: ["evening", "wedding"], featured: true, label: "New", answers: { material: "Vegan leather", fit: "True to size", heel: "10 cm", sole: "Rubber", care: ["Wipe with a damp cloth"] }, goesWith: ["Yellow Day Bag"] },
    { name: "Leather Tote", category: "bags", price: 9900, images: [photo("1624687943971-e86af76d57de"), near("1624687943971-e86af76d57de", 0.5, 0.65)], short: "One large piece of leather, two handles.", text: "A simple bag that gets better every month. The colour gets darker where you touch it, so soon it looks like yours and nobody else's.\n\nIt has one pocket inside for keys and phone.", tags: ["leather", "everyday"], featured: true, label: "New", answers: { material: "Leather", measurements: "36 × 38 × 12 cm", "fits-inside": "A 14 inch laptop, a bottle, a scarf and your lunch", care: leatherCare }, photoStory: [{ image: photo("1637759292654-a12cb2be085e"), title: "It gets older with you", text: "This leather has no plastic layer on top. It takes the light, the rain and your hands, and becomes darker and softer." }], goesWith: ["Fold Wallet", "White Court Sneakers"] },
    { name: "Blue Suede Loafers", category: "loafers", price: 8900, sizes: women, images: [photo("1678784973551-f38208de2529"), near("1678784973073-f6a227408e81", 0.72, 0.78, 2.2)], short: "Soft blue with a golden ring.", text: "A flat loafer with a pointed toe. It looks like the office and feels like Sunday.\n\nBrush the suede in one direction, and it stays even.", tags: ["suede", "flat"], featured: true, label: "New", answers: { material: "Suede", fit: "True to size", heel: "1.5 cm", sole: "Rubber", care: ["Keep dry", "Do not machine wash"] }, goesWith: ["Small Satchel"] },
    { name: "Two Tone Sneakers", category: "sneakers", price: 8400, sizes: all, images: [photo("1603808033192-082d6919d3e1"), near("1603808033192-082d6919d3e1", 0.5, 0.58)], short: "White on top, sand below, orange at the heel.", text: "A sneaker with a little more to say. White leather, sand suede, and a small orange spot that people only see when you walk away.\n\nThe sole is light and does not make marks on the floor.", tags: ["white", "colour"], featured: true, label: "New", answers: { material: "Leather", fit: "Runs small, take one size up", heel: "3 cm", sole: "Rubber", care: ["Wipe with a damp cloth", "Do not machine wash"] }, goesWith: ["Old School Backpack"] }
  ],
  collections: [
    { name: "For every day", slug: "for-every-day", description: "Flat, soft and good with jeans.", image: photo("1636262900147-fb56689b61c5"), products: ["Two Tone Sneakers", "White Court Sneakers", "Blue Suede Loafers", "Leather Tote", "Small Satchel", "Soft Moccasins"] },
    { name: "For the evening", slug: "for-the-evening", description: "A little higher, a little brighter.", image: photo("1789110519533-a8b183a458ce"), products: ["Evening Strap Heels", "Little Bow Heels", "Polished Loafers", "Yellow Day Bag"] },
    { name: "Real leather", slug: "real-leather", description: "Pieces that get better with time.", image: photo("1563433337461-5b65f0834f3a"), products: ["Leather Tote", "Brogue Boots", "Weekend Bag", "Polished Loafers", "Black Lace Boots", "Fold Wallet"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1678784973073-f6a227408e81"), width: 7008, height: 4672 },
        alt: "Blue suede loafers with a golden ring, one of them in a brown box",
        focal: { x: 55, y: 55 },
        photo: "right",
        ratio: "40_60",
        ground: "#f7bb7c",
        eyebrow: "Shoes and bags",
        heading: "Good days start at the bottom",
        description: "Pairs that fit, bags that carry more than you think, and clear words about both.",
        button: ["Shop loafers", toCategory("Loafers")],
        second: ["Find your size", toPage("Find your size")]
      },
      look
    ),
  home: [
    promises("dark", ["We say how every pair fits", "heart"], ["Pay when it arrives", "cash"], ["Every material is named", "shield"], ["A person answers your questions", "chat"]),
    categories("Shop by category"),
    newest("New pairs"),
    needs("Where are you going?", "tall", ["To work", toCategory("Loafers"), photo("1760616172899-0681b97a2de3")], ["For a walk", toCollection("For every day"), photo("1627361673902-c80df14aecdd")], ["To a wedding", toCollection("For the evening"), photo("1553545985-1e0d8781d5db")], ["Out in the rain", toCategory("Boots"), photo("1575583153865-d6c30eb00e87")]),
    story({ title: "Leather that gets better", subtitle: "Our story", text: "New shoes look good on the first day. We like the ones that look good after the third winter.\n\nThat is why we tell you what a pair is made of, how it fits, and how you take care of it.", image: photo("1511283402428-355853756676"), button: "How to care for leather", link: toPage("Care for leather"), tone: "dark" }),
    onSale("On sale now"),
    collections("Collections"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New pairs, before they are gone", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Shoes and bags for every step.", content: "We started with one question: why is it so hard to know if a shoe fits before it is on your foot?\n\nSo we write it down. Every pair says if it runs small or large, how high the heel is, and what it is made of.\n\nWe choose shoes and bags that we would wear ourselves, and that a shoemaker can still repair in a few years.\n\nIf you are not sure about your size, write to us. A person answers, not a machine." },
    { title: "Find your size", slug: "find-your-size", excerpt: "A sheet of paper, a pen, and two minutes.", content: "## How to measure\n\n- Put a sheet of paper on the floor, with one side at the wall.\n- Stand on it with your heel at the wall.\n- Mark the place of your longest toe.\n- Measure from the wall to the mark. That is the length of your foot.\n- Do it with both feet, and take the longer one.\n\n## Good to know\n\n- Measure in the evening. Feet are a little larger then.\n- Wear the socks that you will wear in the shoes.\n- Between two sizes, take the larger one.\n- On every product page you see if a pair runs small or large." },
    { title: "Care for leather", slug: "care-for-leather", excerpt: "Four small habits, and a pair stays with you for years.", content: "## Smooth leather\n\n- Wipe it with a damp cloth.\n- Let it dry slowly, never next to a heater.\n- Rub in a little leather cream, and brush it after ten minutes.\n\n## Suede\n\n- Let mud dry first, then brush it away.\n- Brush in one direction.\n- Use a spray against water before the first rain.\n\n## For all of them\n\n- Do not wear the same pair every day. Leather needs time to dry.\n- Put paper or shoe trees inside.\n- Keep bags away from strong sun, with some paper in them." }
  ],
  faqs: [
    ["How do I find my size?", "Measure your foot and look at the size chart on the product page. The page \"Find your size\" shows how.", "products"],
    ["Does this pair run small?", "Every product page says if a pair is true to size, small or large.", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"],
    ["How do I take care of leather?", "The page \"Care for leather\" has a few simple rules.", "products"]
  ],
  demo: {
    name: "Demo Shoes",
    soldOut: "Black Lace Boots",
    sale: { name: "End of season", percent: 25, collection: { name: "End of season", slug: "end-of-season", description: "The last pairs of the season, for less.", image: photo("1605733160314-4fc7dac4bb16"), products: ["Honey Ankle Boots", "Candy Mules", "Side Zip Boots", "Black Bowling Bag", "Soft Moccasins", "Old School Backpack"] } },
    reviews: [
      ["Two Tone Sneakers", 5, "So light", "I walk a lot at work. My feet are happy for the first time."],
      ["Two Tone Sneakers", 4, "Take one size up", "They run small, as the page says. With 43 they are perfect."],
      ["Leather Tote", 5, "Better every month", "Mine is much darker now, and I love it."],
      ["Leather Tote", 5, "Everything fits", "Laptop, lunch, umbrella. And it still looks good."],
      ["Blue Suede Loafers", 5, "The colour!", "The photo is right. A soft blue that goes with everything."],
      ["Evening Strap Heels", 5, "I danced in them", "Four hours at a wedding, and I did not take them off."],
      ["Evening Strap Heels", 4, "Beautiful, but high", "Practise a little first. The silver ones shine a lot."],
      ["Brogue Boots", 5, "Like from an old film", "The leather smells good and the sole is strong."],
      ["White Court Sneakers", 5, "Simply white", "No logo, no colour. I looked for this for a long time."],
      ["White Court Sneakers", 4, "Easy to clean", "A damp cloth and they are new again."],
      ["Weekend Bag", 5, "Two nights, one bag", "It fits below the seat, and people ask where I got it."],
      ["Polished Loafers", 5, "For my brother's wedding", "He wanted to have them after the party."],
      ["Fold Wallet", 5, "A good present", "My father has used it every day since his birthday."],
      ["Yellow Day Bag", 5, "Makes me smile", "Small, but phone, keys and wallet fit."]
    ],
    newReview: ["Little Bow Heels", 5, "Lovely with my dress", "They are high, but the strap holds the foot well."],
    messages: [
      ["Which size for wide feet?", "Hello, I wear 39 but my feet are wide. Should I take 40 in the blue loafers?"],
      ["Does the tote have a zip?", "Salam, can I close the leather tote at the top? I take the bus every day."]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I change the size?", "Yes, within seven days, if you wore them only at home.", "returns"]
    ]
  }
};
