import { splitHero } from "./heroes.js";
import { categories, closeUp, collections, needs, newest, newsletter, onSale, photo, promises, questions, reviews, shopTheLook, story, toCategory, toCollection, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.7) => closeUp(id, x, y, zoom, "4:5");
const mug = { cream: photo("1630573636050-d85d38b76208"), blue: photo("1630573636067-b2f6133b920b") };
const pair = { rust: photo("1611489704164-6f73c62bd810"), sand: photo("1617597193786-a3afcf869f23") };
const dry = "Wipe with a dry cloth";
const strongBox = "In a strong box with paper filling";

export const home: ShopKit = {
  type: "home",
  look: "warm",
  colours: { primary: "#3b2a20", secondary: "#a1622a" },
  tagline: "Quiet things for warm rooms",
  description: "Vases, candles, cushions and cups. Made simply, made to stay.",
  metaDescription: "Vases, candles, lamps, cushions and cups, with exact measurements and clear words about the material.",
  categories: [
    { key: "vases", name: "Vases", description: "Clay and stone, with flowers or without.", image: photo("1631125915973-e0d155a14e4e") },
    { key: "light", name: "Candles and lamps", description: "Soft light for long evenings.", image: photo("1612293905607-b003de9e54fb") },
    { key: "cushions", name: "Cushions", description: "The fastest way to a new room.", image: photo("1611489704164-6f73c62bd810") },
    { key: "table", name: "For the table", description: "Cups, bowls and plates that you use every day.", image: photo("1630573731828-3d5adb326c94") }
  ],
  products: [
    { name: "Low Clay Bowl", category: "table", price: 1600, images: [photo("1630573636685-cfc2cbc0cece"), near("1630573636685-cfc2cbc0cece", 0.5, 0.55)], short: "For soup, for fruit, for keys.", text: "A wide bowl with a small foot. White inside, open clay outside.\n\nEach one is turned by hand, so no two are exactly the same.", tags: ["kitchen", "clay"], answers: { measurements: "15 cm wide, 6 cm high", material: "Ceramic", weight: "380 g", included: "One bowl, without the plate", packing: strongBox, care: ["Safe in the dishwasher"] } },
    { name: "Stone Grey Vase", category: "vases", price: 3400, images: [photo("1523263889714-d345f8119047"), near("1523263889714-d345f8119047", 0.55, 0.5)], short: "Tall, calm and a little cold.", text: "A bottle shape in light grey with fine lines. It looks good alone on a shelf and best with one long branch.", tags: ["grey", "clay"], answers: { measurements: "28 cm high, 13 cm wide", material: "Ceramic", weight: "1.3 kg", included: "One vase, without flowers", packing: strongBox, care: [dry] } },
    { name: "Sun Cushion", category: "cushions", price: 2200, images: [photo("1575276510486-aa55619a8170"), near("1575276510486-aa55619a8170", 0.25, 0.4)], short: "Orange pattern for a grey sofa.", text: "Woven cotton with a small pattern on both sides. The cover comes off with a zip.\n\nThe filling is inside, so you can use it at once.", tags: ["cotton", "colour"], answers: { measurements: "45 × 45 cm", material: "Cotton", included: "Cover and filling", packing: "Flat in a paper bag", care: ["Wash by hand", "Keep out of strong sun"] } },
    { name: "Speckled Bud Vase", category: "vases", price: 1700, images: [photo("1642523209612-0ba9c676d073"), near("1642523209612-0ba9c676d073", 0.6, 0.5)], short: "For one flower from the garden.", text: "A small vase with a thin neck and brown dots. Put three of them together, or one beside your bed.", tags: ["small", "gift"], answers: { measurements: "14 cm high, 8 cm wide", material: "Clay", weight: "320 g", included: "One vase, without flowers", packing: strongBox, care: [dry] } },
    { name: "Walnut Night Lamp", category: "light", price: 5900, images: [photo("1769255119650-f658d3dbc397"), near("1769255119650-f658d3dbc397", 0.5, 0.55)], short: "A round of wood and a soft white shade.", text: "A small lamp for the bed or a quiet corner. The light is warm, and it does not blind you.\n\nThe switch is on the cable.", tags: ["wood", "bedroom"], stock: 0, answers: { measurements: "32 cm high, 20 cm wide", material: "Wood", weight: "900 g", included: "Lamp and shade, without a bulb", assembly: true, packing: strongBox, care: [dry] } },
    { name: "Green Rib Mug", category: "table", price: 1300, images: [photo("1711915534479-1528c78e918b"), near("1711915534479-1528c78e918b", 0.65, 0.5)], short: "Fine lines that feel good in the hand.", text: "A mug in soft green. The lines are not only pretty: they keep the outside a little cooler.", tags: ["kitchen", "green"], answers: { measurements: "10 cm high, 350 ml", material: "Ceramic", weight: "340 g", included: "One mug", packing: strongBox, care: ["Safe in the dishwasher"] } },
    { name: "White Candle Pair", category: "light", price: 2600, images: [photo("1643122966676-29e8597257f7"), near("1643122966676-29e8597257f7", 0.7, 0.45)], short: "Two white jars with copper lids.", text: "A clean scent of cotton and white tea. Light one in the bathroom, and keep one for guests.\n\nThe jars can be used again.", tags: ["candle", "gift"], answers: { measurements: "8 cm high, 7 cm wide", material: "Glass", weight: "2 × 180 g", included: "Two candles with lids", packing: strongBox } },
    { name: "Speckled Plate", category: "table", price: 1900, images: [photo("1632996547863-828cf385e4cf"), near("1632996547863-828cf385e4cf", 0.5, 0.55)], short: "Food looks better on it. Really.", text: "A flat plate with small dots and an edge that is not perfectly round. We think that is the best part.", tags: ["kitchen", "clay"], answers: { measurements: "27 cm wide", material: "Ceramic", weight: "700 g", included: "One plate", packing: strongBox, care: ["Safe in the dishwasher"] } },
    { name: "White Rib Vase", category: "vases", price: 2400, images: [photo("1660958639203-cbc9bb56955b"), near("1660958639203-cbc9bb56955b", 0.5, 0.65)], short: "Soft lines, like folded paper.", text: "A round white vase with a small neck. It holds a few green branches in place, without any help.", tags: ["white", "gift"], featured: true, answers: { measurements: "16 cm high, 13 cm wide", material: "Ceramic", weight: "600 g", included: "One vase, without flowers", packing: strongBox, care: [dry] }, goesWith: ["Speckled Bud Vase"] },
    { name: "Cup and Board", category: "table", price: 2100, images: [photo("1647164487749-0d2cc2a25644"), near("1647164487749-0d2cc2a25644", 0.5, 0.6)], short: "A coffee, and room for one biscuit.", text: "A low cup on a long small plate. The biscuit has its own place, and so has the spoon.", tags: ["kitchen", "gift"], featured: true, answers: { measurements: "6 cm high, 200 ml, plate 20 cm", material: "Ceramic", weight: "520 g", included: "One cup and one plate", packing: strongBox, care: ["Safe in the dishwasher"] } },
    { name: "Chunky Knit Cushion", category: "cushions", price: 2900, images: [photo("1696774276390-6ce82111140f"), near("1696774276390-6ce82111140f", 0.55, 0.55)], short: "Thick wool look, warm like a jumper.", text: "A big cushion with a deep pattern. It makes a leather sofa soft in one second.\n\nThe cover comes off with a zip.", tags: ["cotton", "winter"], featured: true, answers: { measurements: "50 × 50 cm", material: "Cotton", included: "Cover and filling", packing: "Flat in a paper bag", care: ["Wash by hand"] }, goesWith: ["Two Tone Cushion Pair"] },
    { name: "Amber Jar Candle", category: "light", price: 1900, images: [photo("1602607203475-c5e99918dfc5"), photo("1602607203588-d6d0eda790e3")], short: "Orange, clove and a little wood.", text: "A candle in brown glass with a black lid. The scent is warm, but it does not fill the whole house.\n\nLet it burn for two hours the first time, so the top melts evenly.", tags: ["candle", "gift"], featured: true, label: "New", answers: { measurements: "9 cm high, 8 cm wide", material: "Glass", weight: "220 g", included: "One candle with a lid", packing: strongBox }, goesWith: ["White Rib Vase"] },
    { name: "Two Tone Mug", category: "table", price: 1400, colors: [["Cream", "#e6d6bd", mug.cream], ["Blue", "#b9c6cd", mug.blue]], images: [mug.cream, mug.blue], short: "Glaze on top, open clay below.", text: "A tall mug for tea that takes its time. The brown edge comes from the fire, and it is different on every mug.\n\nThe small plate is part of it.", tags: ["kitchen", "gift"], featured: true, label: "New", answers: { measurements: "11 cm high, 300 ml", material: "Ceramic", weight: "450 g", included: "One mug and one small plate", packing: strongBox, care: ["Safe in the dishwasher"] }, goesWith: ["Speckled Plate", "Low Clay Bowl"] },
    { name: "Wave Table Lamp", category: "light", price: 8900, images: [photo("1667312939978-64cf31718a6e"), near("1667312939978-64cf31718a6e", 0.2, 0.7, 1.9)], short: "A lamp that is beautiful when it is off.", text: "A foot like a soft knot, and a wide shade in linen. It makes a round, warm light on the wall behind it.\n\nPut it on a low cupboard, with a few books beside it.", tags: ["light", "living room"], featured: true, label: "New", stock: 4, answers: { measurements: "44 cm high, 30 cm wide", material: "Ceramic", weight: "2.4 kg", included: "Lamp and shade, without a bulb", assembly: true, packing: strongBox, care: [dry] }, goesWith: ["Ring Vase"] },
    { name: "Two Tone Cushion Pair", category: "cushions", price: 4200, colors: [["Rust and sand", "#a5562c", pair.rust], ["Only sand", "#cfc4b4", pair.sand]], images: [pair.rust, photo("1611490135455-3a02bb9eb653"), pair.sand], short: "Two cushions that belong together.", text: "Heavy linen in sand and rust, with a thin line around the edge. They are firm, and they stay in shape.\n\nPut one at each end of the sofa, or both on a chair.", tags: ["linen", "living room"], featured: true, label: "New", answers: { measurements: "2 × 45 × 45 cm", material: "Cotton", included: "Two covers and two fillings", packing: "Flat in a paper bag", care: ["Wash by hand", "Keep out of strong sun"] }, goesWith: ["Chunky Knit Cushion"] },
    { name: "Three Clay Vases", category: "vases", price: 7900, images: [photo("1631125915973-e0d155a14e4e"), photo("1631125915902-d8abe9225ff2"), near("1631125916276-69bcd14e3980", 0.5, 0.55)], short: "Three shapes, one quiet family.", text: "Raw clay, white wash, and the marks of the hand that made them. They need no flowers.\n\nThey are not made for water. Use dry branches, or nothing.", tags: ["clay", "living room"], featured: true, label: "New", stock: 5, answers: { measurements: "18, 21 and 24 cm high", material: "Clay", weight: "3.1 kg", included: "Three vases, without flowers", packing: "Each one in its own box", care: [dry] }, photoStory: [{ image: photo("1631125915732-b98f8774f675"), title: "You see the hand", text: "Small waves, small dents. They come from fingers, not from a machine, and every set is a little different." }], goesWith: ["Wave Table Lamp"] },
    { name: "Ring Vase", category: "vases", price: 3900, images: [photo("1643569556871-91ec60671ed7"), near("1643569556871-91ec60671ed7", 0.5, 0.45)], short: "A circle with a hole, and a place for one branch.", text: "The one that everybody touches. It is light, matt and smooth, and it stands well.\n\nPut one dry branch inside, and it is a picture.", tags: ["clay", "gift"], featured: true, label: "New", answers: { measurements: "24 cm high, 20 cm wide", material: "Ceramic", weight: "950 g", included: "One vase, without flowers", packing: strongBox, care: [dry] }, goesWith: ["White Rib Vase", "Amber Jar Candle"] }
  ],
  collections: [
    { name: "Living room", slug: "living-room", description: "Light, clay and soft corners.", image: photo("1667312939978-64cf31718a6e"), products: ["Wave Table Lamp", "Three Clay Vases", "Two Tone Cushion Pair", "Ring Vase", "Chunky Knit Cushion"] },
    { name: "Gifts", slug: "gifts", description: "Small things that are never wrong.", image: photo("1707944145479-12755f0434d8"), products: ["Amber Jar Candle", "Two Tone Mug", "Speckled Bud Vase", "Cup and Board", "White Candle Pair", "Ring Vase"] },
    { name: "Long evenings", slug: "long-evenings", description: "Candles, lamps and something to hold on to.", image: photo("1603006905003-be475563bc59"), products: ["Amber Jar Candle", "Wave Table Lamp", "White Candle Pair", "Chunky Knit Cushion", "Two Tone Mug"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1677761640321-b80251be00ca"), width: 5464, height: 8192 },
        alt: "Two clay vases in the evening sun, in front of heavy linen",
        focal: { x: 55, y: 64 },
        photo: "left",
        ground: "#e4d9c6",
        eyebrow: "Home and gifts",
        heading: "Quiet things for warm rooms",
        description: "Clay, linen, wood and light. With exact measurements, so it fits before it arrives.",
        button: ["See the living room", toCollection("Living room")],
        second: ["Find a gift", toCollection("Gifts")]
      },
      look
    ),
  home: [
    promises("soft", ["Exact measurements everywhere", "heart"], ["Packed in strong boxes", "shield"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    newest("New in the shop"),
    shopTheLook("One corner, two things", "Touch a dot to see what it is", photo("1667312939978-64cf31718a6e"), 0.8, [{ product: "Wave Table Lamp", x: 21, y: 66 }, { product: "Amber Jar Candle", x: 54, y: 71 }]),
    categories("Shop by category"),
    story({ title: "Made by hand, a little uneven", subtitle: "Our story", text: "A machine makes every bowl the same. A hand does not, and that is why we like it.\n\nThe small waves and dots are not mistakes. They show that somebody sat there and made it.", image: photo("1631125915732-b98f8774f675"), button: "Read more about us", link: toPage("About us") }),
    needs("Who is it for?", "round", ["For a friend", toCollection("Gifts"), photo("1707944145479-12755f0434d8")], ["For a new flat", toCollection("Living room"), photo("1611490135455-3a02bb9eb653")], ["For tea drinkers", toCategory("For the table"), mug.cream], ["For cold nights", toCollection("Long evenings"), photo("1603006905003-be475563bc59")]),
    onSale("On sale now"),
    collections("Collections"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New things for your home", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Quiet things for warm rooms.", content: "We like rooms where you want to sit down. They do not need much: a lamp, a cushion, a cup that feels good in the hand.\n\nWe look for things that are made simply and stay beautiful. Many of them are made by hand, so each one is a little different.\n\nOn every page you find the exact measurements, the material and how it is packed. No surprises.\n\nIf you are not sure if it fits, send us a photo of your room. A person answers, not a machine." },
    { title: "Will it fit?", slug: "will-it-fit", excerpt: "A piece of paper is the best helper.", content: "## Before you order\n\n- Read the measurements on the product page. Height first, then width.\n- Cut the shape out of old newspaper, and put it where the thing will stand.\n- Leave it there for a day. You will know.\n\n## A few simple rules\n\n- A lamp beside the sofa: the light should be as high as your eyes when you sit.\n- Things on a shelf look good in threes, with different heights.\n- A cushion of 45 cm is right for most sofas. For a deep one, take 50 cm.\n- A vase should be about half as high as the flowers in it." },
    { title: "Care", slug: "care", excerpt: "So that it stays beautiful.", content: "## Clay and ceramic\n\n- Wipe raw clay with a dry cloth. It does not like water.\n- Cups and plates with glaze can go into the dishwasher, if the product page says so.\n\n## Candles\n\n- Let a new candle burn until the whole top is melted.\n- Cut the wick to half a centimetre before you light it again.\n- Never leave a burning candle alone, and keep it away from children and curtains.\n\n## Cushions\n\n- Shake them every week, and they stay full.\n- Wash the cover by hand with cold water." }
  ],
  faqs: [
    ["How large is it really?", "Every product page has exact measurements. The page \"Will it fit?\" has a simple trick with newspaper.", "products"],
    ["What if it breaks on the way?", "We pack everything well. If something is broken, send us a photo at once, and we find a solution.", "shipping"],
    ["Can you pack it as a gift?", "Write it in the note at the checkout, and we see what we can do.", "orders"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Home",
    soldOut: "Walnut Night Lamp",
    sale: { name: "Table week", percent: 15, collection: { name: "Table week", slug: "table-week", description: "Bowls, plates and small vases for less, until the end of the week.", image: photo("1632996547863-828cf385e4cf"), products: ["Low Clay Bowl", "Speckled Plate", "Green Rib Mug", "Stone Grey Vase", "Sun Cushion", "White Candle Pair"] } },
    reviews: [
      ["Ring Vase", 5, "Everybody touches it", "It is lighter than I thought, and it stands very well."],
      ["Ring Vase", 5, "Like a small sculpture", "One dry branch, and my shelf is done."],
      ["Three Clay Vases", 5, "So beautiful", "Each one came in its own box. Nothing was broken."],
      ["Three Clay Vases", 4, "Only for dry flowers", "They say it on the page, and it is true. No water."],
      ["Wave Table Lamp", 5, "Lovely light", "My living room looks like a hotel now."],
      ["Amber Jar Candle", 5, "Smells of winter", "Warm, not too strong. I bought three more for my friends."],
      ["Amber Jar Candle", 4, "Good scent", "I wish there was a bigger one."],
      ["Two Tone Mug", 5, "My morning mug", "It feels good in the hand. The blue one is for my husband."],
      ["Two Tone Mug", 5, "Even nicer than the photo", "The brown edge is different on both of mine."],
      ["Two Tone Cushion Pair", 5, "New sofa for little money", "It is the same sofa, but nobody believes me."],
      ["Chunky Knit Cushion", 5, "So soft", "My cat has it now. I need another one."],
      ["White Rib Vase", 5, "A good present", "I gave it to my mother with some green branches."],
      ["Cup and Board", 4, "Sweet idea", "Small, but perfect for an espresso and a biscuit."]
    ],
    newReview: ["Speckled Plate", 5, "Real handwork", "Four plates, and all of them a little different. I love that."],
    messages: [
      ["Will the lamp fit?", "Hello, my cupboard is only 25 cm deep. Is the table lamp too wide for it?"],
      ["Twelve mugs for my office", "Salam, I need twelve mugs as presents for my team. Can you pack each one alone?"]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["Can I send something back?", "Yes, within seven days, if you did not use it. Please send it in its box.", "returns"]
    ]
  }
};
