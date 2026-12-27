import { splitHero } from "./heroes.js";
import { categories, closeUp, collections, needs, newest, newsletter, onSale, photo, promises, questions, reviews, story, toCategory, toCollection, toEverything, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.7) => closeUp(id, x, y, zoom);
const light = "Light: near a window, but not in the hot sun\nWater: once a week, less in winter\nGood to know: keep it away from cats and small children";

/** For a shop that sells something we have no kind for. Its words fit everything, and its products come from four trades. */
export const other: ShopKit = {
  type: "other",
  look: "clean",
  colours: { primary: "#14532d", secondary: "#c2410c" },
  tagline: "Good things, well chosen",
  description: "A small shop with things that we use ourselves. Plants, paper, coffee and gifts.",
  metaDescription: "A small shop with plants, paper, coffee and gifts. Clear words, clear prices, and a person who answers.",
  categories: [
    { key: "plants", name: "Plants", description: "Green friends that forgive a lot.", image: photo("1746393877488-1dfd62264775") },
    { key: "paper", name: "Paper", description: "For lists, letters and big ideas.", image: photo("1601001435957-74f0958a93fb") },
    { key: "kitchen", name: "Coffee and cups", description: "For the first good minutes of the day.", image: photo("1712402832925-d41c446883d3") },
    { key: "gifts", name: "Gifts", description: "Packed and ready to give.", image: photo("1707944145479-12755f0434d8") }
  ],
  products: [
    { name: "Pink Desk Set", category: "paper", price: 1900, images: [photo("1522836924445-4478bdeb860c"), near("1522836924445-4478bdeb860c", 0.4, 0.6)], short: "Three thin books for three kinds of thoughts.", text: "One for work, one for home, one for everything else. The paper is smooth, so the pen runs well.", tags: ["paper", "set"], answers: { material: "Paper and card", measurements: "21 × 14 cm", weight: "360 g", included: "Three books with 48 pages each" } },
    { name: "Classic School Book", category: "paper", price: 650, images: [photo("1599081595476-75608b796d52"), near("1599081595476-75608b796d52", 0.45, 0.45)], short: "Black, white and full of memories.", text: "The notebook that everybody knows. Strong cover, sewn pages, and a white field for your name.", tags: ["paper", "school"], answers: { material: "Paper and card", measurements: "24 × 19 cm", weight: "280 g", included: "One book with 100 pages" } },
    { name: "Tall Room Plant", category: "plants", price: 4900, images: [photo("1550731827-6ec2951e3099"), near("1550731827-6ec2951e3099", 0.5, 0.35)], short: "Long dark leaves for an empty corner.", text: "It grows slowly and does not ask for much. Good for people who forget to water.\n\nIt comes in a simple pot that fits into your own.", tags: ["plant", "large"], answers: { measurements: "70 to 80 cm high", weight: "3 kg", included: "Plant and simple pot", "good-to-know": light } },
    { name: "Sand Coffee Bag", category: "kitchen", price: 1500, images: [photo("1651761483492-7d2e26dd3455"), near("1651761483492-7d2e26dd3455", 0.5, 0.55)], short: "Mild, round, a little like nuts.", text: "Whole beans for people who drink their coffee slowly. Light brown, not burnt.\n\nClose the bag well, and keep it in a dark place.", tags: ["coffee", "beans"], stock: 0, answers: { material: "Arabica beans", weight: "250 g", included: "One bag of whole beans" } },
    { name: "Two Small Cacti", category: "plants", price: 1400, images: [photo("1622783304416-bca58a3ed540"), near("1622783304416-bca58a3ed540", 0.6, 0.7)], short: "One green, one pink, both easy.", text: "Two little cacti in white pots. They love light and do not love water.\n\nA good first plant for a desk.", tags: ["plant", "small"], answers: { measurements: "10 cm high", weight: "400 g", included: "Two plants with pots", "good-to-know": light } },
    { name: "White Mug", category: "kitchen", price: 900, images: [photo("1680818080459-1b9ad0e9cd78"), near("1680818080459-1b9ad0e9cd78", 0.5, 0.45)], short: "A plain mug, a bit larger than others.", text: "White, smooth and strong. It can go into the dishwasher and into the microwave.", tags: ["kitchen", "white"], featured: true, answers: { material: "Porcelain", measurements: "11 cm high, 350 ml", weight: "360 g", included: "One mug" }, goesWith: ["Morning Coffee"] },
    { name: "Drawn Flower Book", category: "paper", price: 1200, images: [photo("1603188389888-7b80bd0a7e3e"), near("1603188389888-7b80bd0a7e3e", 0.5, 0.45)], short: "White lines on brown paper.", text: "A book with a flower on the cover and empty pages inside. For drawings, recipes, or a letter to yourself.", tags: ["paper", "gift"], featured: true, answers: { material: "Recycled paper", measurements: "20 × 14 cm", weight: "240 g", included: "One book with 80 pages, and a string" } },
    { name: "Morning Plant", category: "plants", price: 1100, images: [photo("1533626904905-cc52fd99285e"), near("1533626904905-cc52fd99285e", 0.5, 0.55)], short: "Soft leaves in a small brown pot.", text: "A little plant for the window in the kitchen. It turns to the light, so turn the pot once a week.", tags: ["plant", "small"], featured: true, answers: { measurements: "18 cm high", weight: "500 g", included: "Plant and pot", "good-to-know": light } },
    { name: "Wrapped Surprise Box", category: "gifts", price: 3900, images: [photo("1707944145479-12755f0434d8"), near("1707944145479-12755f0434d8", 0.45, 0.6)], short: "We choose, you give.", text: "A green box with four small things from our shop. Write in the note at the checkout who it is for, and we choose what fits.\n\nThe box is wrapped, with a card for your words.", tags: ["gift", "set"], featured: true, label: "New", answers: { measurements: "24 × 18 × 12 cm", included: "Four small things, a box, ribbon and a card" }, personalText: { label: "Words on the card", hint: "Write them exactly as they should stand on the card", maxLength: 120, isRequired: false }, goesWith: ["Drawn Flower Book"] },
    { name: "Blue Pocket Book", category: "paper", price: 950, images: [photo("1647559709298-c0e3dcb47092"), near("1647559709298-c0e3dcb47092", 0.45, 0.5)], short: "Firm cover, soft paper, one strong band.", text: "It fits into every bag, and the band keeps it closed. The pages have small dots, so you can write and draw.", tags: ["paper", "everyday"], featured: true, label: "New", answers: { material: "Paper and firm card", measurements: "21 × 14 cm", weight: "320 g", included: "One book with 160 pages, without the pen" }, goesWith: ["Four Colour Books"] },
    { name: "Coffee for Two", category: "gifts", price: 3200, images: [photo("1661313647610-de652aca54c5"), near("1661313647610-de652aca54c5", 0.55, 0.5)], short: "One bag, two mugs, one slow Sunday.", text: "Our morning coffee with two white mugs in one box. A present that is always used.", tags: ["gift", "coffee"], featured: true, answers: { weight: "1.1 kg", included: "250 g of coffee and two mugs" }, goesWith: ["Wrapped Surprise Box"] },
    { name: "Four Colour Books", category: "paper", price: 2400, images: [photo("1601001435957-74f0958a93fb"), near("1601001435957-74f0958a93fb", 0.55, 0.5)], short: "Mint, sky, sand and rust.", text: "Four thin books in soft colours. Give each project its own, and you never look for a page again.", tags: ["paper", "set"], featured: true, label: "New", answers: { material: "Paper and soft card", measurements: "21 × 15 cm", weight: "520 g", included: "Four books with 64 pages each" }, goesWith: ["Blue Pocket Book"] },
    { name: "Morning Coffee", category: "kitchen", price: 1600, images: [photo("1712402832925-d41c446883d3"), near("1712402832925-d41c446883d3", 0.6, 0.6)], short: "Dark, warm, with a little chocolate.", text: "A strong coffee that is good with milk. Tell us in the note if we should grind it for you.\n\nIt is best in the first weeks after opening.", tags: ["coffee", "beans"], featured: true, label: "New", answers: { material: "Arabica and robusta beans", weight: "250 g", included: "One bag of whole beans, without the cup" }, goesWith: ["White Mug"] },
    { name: "Star Plant in White", category: "plants", price: 1300, images: [photo("1746393877488-1dfd62264775"), near("1746393877488-1dfd62264775", 0.5, 0.72)], short: "It looks like a flower, and it is only leaves.", text: "A round little plant that lives on almost nothing. Put it on your desk, and look at it when the screen gets too much.\n\nThe white pot is part of it.", tags: ["plant", "small"], featured: true, label: "New", answers: { measurements: "12 cm high, 14 cm wide", weight: "600 g", included: "Plant and pot", "good-to-know": light }, goesWith: ["Two Small Cacti"] },
    { name: "Trailing Green Plant", category: "plants", price: 2600, images: [photo("1721243118225-0f6ebce3c9cd"), near("1721243118225-0f6ebce3c9cd", 0.45, 0.45)], short: "Long arms, quick to grow, hard to upset.", text: "Put it on a shelf and let it hang down. If it gets too long, cut a piece, put it in water, and you have a second one.\n\nIt tells you when it is thirsty: the leaves hang a little.", tags: ["plant", "easy"], featured: true, label: "New", stock: 5, answers: { measurements: "35 cm high, with long arms", weight: "1.2 kg", included: "Plant and pot, without the ladder", "good-to-know": light }, photoStory: [{ image: near("1721243118225-0f6ebce3c9cd", 0.45, 0.45, 2.4), title: "New leaves every week", text: "In spring and summer you can almost watch it grow. The youngest leaves are a little lighter." }], goesWith: ["Star Plant in White", "Morning Plant"] }
  ],
  collections: [
    { name: "Best sellers", slug: "best-sellers", description: "What most people take home.", image: photo("1721243118225-0f6ebce3c9cd"), products: ["Trailing Green Plant", "Morning Coffee", "Four Colour Books", "Blue Pocket Book", "White Mug", "Wrapped Surprise Box"] },
    { name: "Small presents", slug: "small-presents", description: "Good ideas that do not cost much.", image: photo("1668463876833-339717e58c4c"), products: ["Star Plant in White", "Drawn Flower Book", "Coffee for Two", "Two Small Cacti", "Blue Pocket Book"] },
    { name: "For your desk", slug: "for-your-desk", description: "Work feels better with one green leaf.", image: photo("1522836924445-4478bdeb860c"), products: ["Blue Pocket Book", "Four Colour Books", "Star Plant in White", "White Mug", "Pink Desk Set"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1721243118225-0f6ebce3c9cd"), width: 4500, height: 4500 },
        alt: "A green plant with long arms on a small white ladder",
        focal: { x: 45, y: 55 },
        photo: "right",
        ground: "#e6e9e7",
        eyebrow: "A small shop",
        heading: "Good things, well chosen",
        description: "We sell what we use ourselves. Have a look around, and ask us anything.",
        button: ["See everything", toEverything],
        second: ["Find a present", toCollection("Small presents")]
      },
      look
    ),
  home: [
    promises("dark", ["Chosen by hand", "heart"], ["Clear prices", "star"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    categories("Shop by category"),
    newest("New in the shop"),
    story({ title: "A small shop with an open door", subtitle: "Our story", text: "We do not have ten thousand things. We have a few, and we know every one of them.\n\nIf you want to know more about something, ask us. We like to talk about it.", image: photo("1661313647591-fa36131328e8"), button: "Read more about us", link: toPage("About us") }),
    needs("What are you looking for?", "words", ["A small present", toCollection("Small presents")], ["Something for my desk", toCollection("For your desk")], ["A plant that is easy", toCategory("Plants")], ["What others buy", toCollection("Best sellers")]),
    onSale("On sale now"),
    collections("Collections"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("News from the shop", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Good things, well chosen.", content: "This is a small shop. We choose everything ourselves, and we only sell what we would also give to a friend.\n\nOn every page you find what it is made of, how large it is, and what is in the package.\n\nIf something is not clear, write to us. A person answers, not a machine.\n\nThank you for being here." },
    { title: "How it works", slug: "how-it-works", excerpt: "From the first look to the open box.", content: "## Order\n\n- Put what you like into the bag.\n- Write your name, address and phone number at the checkout.\n- Choose how you want to pay. You can also pay when it arrives.\n\n## After that\n\n- You see the number of your order at once. Please keep it.\n- With this number and your phone number you can look up where your order is.\n\n## Something is wrong?\n\n- Write to us and tell us your order number.\n- A photo helps a lot, if something arrived broken." }
  ],
  faqs: [
    ["How do I order?", "Put it into the bag, go to the checkout, and write where we should send it. The page \"How it works\" shows each step.", "orders"],
    ["Where is my order?", "Open \"Track your order\" and write your order number and your phone number.", "orders"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"],
    ["I have a question about a product", "Touch \"Ask about this product\" on its page, or write to us. A person answers.", "products"]
  ],
  demo: {
    name: "Demo Store",
    soldOut: "Sand Coffee Bag",
    sale: { name: "Good to have", percent: 20, collection: { name: "Good to have", slug: "good-to-have", description: "Six small things for less, until the end of the week.", image: photo("1599081595476-75608b796d52"), products: ["Pink Desk Set", "Classic School Book", "Tall Room Plant", "Two Small Cacti", "White Mug", "Drawn Flower Book"] } },
    reviews: [
      ["Trailing Green Plant", 5, "It grows so fast", "I already gave a small one to my neighbour."],
      ["Trailing Green Plant", 5, "Came in good shape", "Well packed, not one leaf was broken."],
      ["Star Plant in White", 5, "My desk friend", "I forget to water it, and it does not mind."],
      ["Morning Coffee", 5, "Smells wonderful", "Strong, but not bitter. Very good with milk."],
      ["Morning Coffee", 4, "Good coffee", "I would like a bigger bag."],
      ["Four Colour Books", 5, "Beautiful colours", "One for each of my children, and one for me."],
      ["Blue Pocket Book", 5, "Good paper", "The ink does not come through to the other side."],
      ["Blue Pocket Book", 4, "Nice and firm", "I take it everywhere. The band is strong."],
      ["Wrapped Surprise Box", 5, "She was so happy", "I wrote that my mother likes flowers, and everything in the box was right."],
      ["White Mug", 5, "Simple", "A mug that is only a mug. Perfect."],
      ["Coffee for Two", 5, "A good present", "We drank it together on the same day."],
      ["Drawn Flower Book", 5, "Too pretty to write in", "But I did it, and I am glad."]
    ],
    newReview: ["Two Small Cacti", 5, "Small and sweet", "They stand beside my computer and make me smile."],
    messages: [
      ["Can you send it as a present?", "Hello, can you send the surprise box straight to my sister, without the price?"],
      ["Do you have bigger plants?", "Salam, I am looking for a plant of about one and a half metres for my office."]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I send something back?", "Yes, within seven days, if you did not use it.", "returns"]
    ]
  }
};
