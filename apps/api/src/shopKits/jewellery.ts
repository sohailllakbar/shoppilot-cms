import { splitHero } from "./heroes.js";
import { categories, closeUp, favourites, needs, newsletter, onSale, photo, promises, questions, reviews, shopTheLook, story, toCategory, toCollection, toPage } from "./parts.js";
import type { KitProduct, ShopKit } from "./types.js";

const rings = ["5", "6", "7", "8", "9"];
const gold: [string, string] = ["Gold", "#d4af37"];
const silver: [string, string] = ["Silver", "#c4c6c9"];
const rose: [string, string] = ["Rose gold", "#b76e79"];
const near = (id: string, x: number, y: number, zoom = 1.8) => closeUp(id, x, y, zoom, "1:1");
const care = ["Keep away from water", "Keep away from perfume", "Clean with a soft cloth", "Store it in its box"];
const plated = { material: "Gold plated brass", care };
const engraving = (maxLength: number): KitProduct["personalText"] => ({ label: "Engraving", hint: "A name, a date or two letters. We engrave exactly what you write.", maxLength, isRequired: false });

export const jewellery: ShopKit = {
  type: "jewellery",
  look: "fine",
  colours: { primary: "#1c1917", secondary: "#927034" },
  tagline: "Quiet pieces for loud moments",
  description: "Rings, necklaces, earrings and bracelets. For every day, and for the big ones.",
  metaDescription: "Rings, necklaces, earrings and bracelets, with a ring size guide and the metal and stone of every piece.",
  categories: [
    { key: "rings", name: "Rings", description: "Thin bands, bright stones and rings that carry a name.", image: near("1713950920412-97799efdf870", 0.5, 0.5, 1.2), sizeChart: { unit: "", note: "Measure the inside of a ring that fits you, or put a strip of paper around your finger.", columns: ["Inside of the ring", "Around the finger", "UK size"], rows: [["5", "15.7 mm", "49.3 mm", "J ½"], ["6", "16.5 mm", "51.9 mm", "L ½"], ["7", "17.3 mm", "54.4 mm", "N ½"], ["8", "18.1 mm", "57 mm", "P ½"], ["9", "18.9 mm", "59.5 mm", "R ½"]] } },
    { key: "necklaces", name: "Necklaces", description: "Fine chains for every day, and full sets for a wedding.", image: photo("1721103418312-b0057a8c31c2") },
    { key: "earrings", name: "Earrings", description: "Studs, hoops and drops that move with you.", image: photo("1652766540048-de0a878a3266") },
    { key: "bracelets", name: "Bracelets", description: "Bangles, cuffs and chains, alone or many together.", image: photo("1689367436629-1d288f1e23b6") }
  ],
  products: [
    { name: "Silver Chandelier Earrings", category: "earrings", price: 5900, images: [photo("1632974754836-5aec43c7e3de"), near("1632974754836-5aec43c7e3de", 0.45, 0.65)], short: "Long, light and full of small lines.", text: "Fine arches with small drops that move when you turn your head. They look rich, and they are light to wear.\n\nWear your hair up, and leave the necklace at home.", tags: ["silver", "party", "drops"], answers: { material: "Sterling silver", measurements: "7 cm long", weight: "9 g for the pair", care } },
    { name: "Two Row Bracelet", category: "bracelets", price: 3400, colors: [rose, gold], images: [photo("1689397136362-dce64e557fcc"), near("1689397136362-dce64e557fcc", 0.45, 0.45)], short: "Two thin chains and one small sun.", text: "Two fine chains that lie close together, with a round piece of small stones in the middle.\n\nThe lock has three places, so it fits a thin and a wide wrist.", tags: ["chain", "everyday", "gift"], answers: { ...plated, stone: "Cubic zirconia", measurements: "16 to 19 cm" } },
    { name: "Rosy Drop Earrings", category: "earrings", price: 4100, images: [photo("1629224316810-9d8805b95e76"), near("1629224316810-9d8805b95e76", 0.7, 0.62, 1.7)], short: "A warm brown stone in a rose golden frame.", text: "Two stones on a thin line, a small one at the ear and a large one below. The colour is warm and goes with every skin.\n\nThey close with a click at the back.", tags: ["drops", "stones", "party"], answers: { ...plated, stone: "Cubic zirconia", measurements: "4 cm long" }, goesWith: ["Rosy Crystal Bangles"] },
    { name: "Rosy Crystal Bangles", category: "bracelets", price: 7400, images: [photo("1611591437281-460bfbe1220a"), near("1611591437281-460bfbe1220a", 0.4, 0.7, 1.6)], short: "Two bangles, like leaves in the light.", text: "Two wide bangles with a pattern of leaves and small stones. Wear them on one arm, or one on each side.\n\nThey open at the side with a small lock.", tags: ["bangles", "wedding", "set"], stock: 5, answers: { ...plated, stone: "Cubic zirconia", measurements: "2 bangles, 58 mm wide inside" }, goesWith: ["Two Row Bracelet"] },
    { name: "Plain Band Ring", category: "rings", price: 3200, sizes: rings, colors: [gold, silver], images: [photo("1589207212797-cfd546dea0fe"), near("1589207212797-cfd546dea0fe", 0.5, 0.5, 2.4)], short: "A simple band, ready for your words.", text: "A round band with a soft edge. It is comfortable from the first hour, and it goes with every other ring.\n\nWe can engrave a name or a date on the inside.", tags: ["band", "everyday", "engraving"], featured: true, answers: { material: "Sterling silver", measurements: "4 mm wide", care }, personalText: engraving(16), goesWith: ["Solitaire Ring", "Blue Eye Bracelet"] },
    { name: "Leaf Necklace Set", category: "necklaces", price: 13900, images: [photo("1758995115857-2de1eb6283d0"), near("1758995115857-2de1eb6283d0", 0.5, 0.45)], short: "A wide golden necklace with matching earrings.", text: "A festive set with a long front, made of small golden leaves. The earrings have the same leaves.\n\nThe chain at the back can be made shorter or longer.", tags: ["set", "wedding", "gold"], stock: 4, answers: { ...plated, measurements: "Necklace 42 to 48 cm, earrings 5 cm", weight: "64 g" }, goesWith: ["Golden Bangle Set"] },
    { name: "Blue Stone Signet Ring", category: "rings", price: 7900, sizes: ["7", "8", "9"], images: [photo("1561812350-932aed735105"), near("1561812350-932aed735105", 0.55, 0.6)], short: "One deep blue stone on a strong ring.", text: "A wide ring with a square blue stone and rows of small white stones on both sides. It fills the finger, for women and for men.\n\nTake your normal size.", tags: ["stone", "statement", "men"], stock: 3, answers: { ...plated, stone: "Cubic zirconia", "stone-weight": "3 carat", measurements: "Stone 9 x 9 mm" } },
    { name: "Crystal Leaf Earrings", category: "earrings", price: 4300, colors: [gold, silver], images: [photo("1665783127064-a6dbb973853a"), near("1665783127064-a6dbb973853a", 0.45, 0.5)], short: "Small leaves of light, one below the other.", text: "Clear stones in the shape of leaves. In the evening they catch every lamp in the room.\n\nThey come with a soft second stopper, so they do not turn.", tags: ["drops", "wedding", "party"], featured: true, answers: { ...plated, stone: "Cubic zirconia", measurements: "4.5 cm long" }, goesWith: ["Crystal Wave Bangle"] },
    { name: "Chunky Chain Bracelet", category: "bracelets", price: 4600, colors: [gold, silver], images: [photo("1602173574767-37ac01994b2a"), near("1602173574767-37ac01994b2a", 0.45, 0.55)], short: "Large links, light on the wrist.", text: "A chain that you can see from across the room. The links are hollow, so it is lighter than it looks.\n\nIt closes with a strong hook.", tags: ["chain", "statement"], answers: { ...plated, measurements: "19 cm", weight: "21 g" }, goesWith: ["Classic Golden Hoops"] },
    { name: "Heart Duo Ring", category: "rings", price: 3900, sizes: rings, images: [photo("1629118639934-2b241503956c"), near("1629118639934-2b241503956c", 0.5, 0.5)], short: "Two thin rings that make one heart.", text: "Two fine rings with small stones. Wear them together, and they make a heart. Or keep one, and give one away.\n\nThe set has both rings, in the same size.", tags: ["gift", "stones", "set"], answers: { ...plated, stone: "Cubic zirconia", measurements: "2 mm wide each" } },
    { name: "Red Stone Flower Studs", category: "earrings", price: 3600, images: [photo("1588891805983-fee12d508e31"), near("1588891805983-fee12d508e31", 0.7, 0.5, 1.6)], short: "A red heart inside a ring of light.", text: "Round flowers with a deep red stone in the middle. Small enough for the office, bright enough for Eid.\n\nThe pin is smooth and does not catch in your hair.", tags: ["studs", "festive"], answers: { ...plated, stone: "Cubic zirconia", measurements: "14 mm wide" }, goesWith: ["Festive Pearl Necklace"] },
    { name: "Golden Bangle Set", category: "bracelets", price: 6900, images: [photo("1611107683227-e9060eccd846"), near("1611107683227-e9060eccd846", 0.55, 0.45)], short: "A full arm, in one box.", text: "Slim bangles with a twisted edge. Wear all of them for a wedding, or two with jeans.\n\nThey are measured inside, from edge to edge.", tags: ["bangles", "wedding", "set"], answers: { ...plated, measurements: "6 bangles, 60 mm wide inside" }, goesWith: ["Leaf Necklace Set", "Festive Pearl Necklace"] },
    { name: "Classic Golden Hoops", category: "earrings", price: 2800, colors: [gold, silver, rose], images: [photo("1631982681280-8ca46226a5c9"), near("1631982681280-8ca46226a5c9", 0.55, 0.5, 1.5)], short: "The pair that you wear every day.", text: "Round, thin and light. You forget that you wear them, until somebody asks where they are from.\n\nThey close with a click.", tags: ["hoops", "everyday"], featured: true, answers: { ...plated, measurements: "35 mm wide, 2 mm thick", weight: "4 g for the pair" }, goesWith: ["Coin Charm Necklace", "Chunky Chain Bracelet"] },
    { name: "Blossom Open Ring", category: "rings", price: 2900, images: [photo("1701777696682-16e569fa8597"), near("1701777696682-16e569fa8597", 0.5, 0.5, 1.7)], short: "Small flowers around your finger.", text: "Fine branches with flowers of clear stones. The ring is open at the back, so it fits almost every finger.\n\nPress it gently, and only a little.", tags: ["stones", "gift", "everyday"], stock: 14, answers: { ...plated, stone: "Cubic zirconia", measurements: "Can be adjusted, fits ring sizes 5 to 8" } },
    { name: "Lace Necklace Set", category: "necklaces", price: 15900, images: [photo("1758995115682-1452a1a9e35b"), near("1758995115682-1452a1a9e35b", 0.5, 0.4)], short: "Golden lace for the neck, with long earrings.", text: "Hundreds of small rings, joined like lace. It lies flat on the skin and moves with you.\n\nThe earrings are long and thin, so the necklace stays the star.", tags: ["set", "wedding", "gold"], stock: 0, answers: { ...plated, measurements: "Necklace 40 to 46 cm, earrings 4 cm", weight: "58 g" }, goesWith: ["Golden Bangle Set"] },
    { name: "Lattice Band Ring", category: "rings", price: 8400, sizes: ["6", "7", "8"], images: [photo("1588892239270-bab4a57b4b67"), near("1588892239270-bab4a57b4b67", 0.5, 0.5, 1.6)], short: "A wide band with a window of stones.", text: "A wide ring with an open pattern, and a small stone in every window. One is enough for the whole hand.\n\nWide rings feel tighter. If you are between two sizes, take the larger one.", tags: ["statement", "stones", "party"], stock: 3, answers: { ...plated, stone: "Cubic zirconia", measurements: "12 mm wide" } },
    { name: "Blue Eye Bracelet", category: "bracelets", price: 3800, images: [photo("1721206624492-3d05631471ea"), near("1721206624492-3d05631471ea", 0.5, 0.5, 1.7)], short: "A small blue eye on a fine chain.", text: "A thin chain with long links and one blue eye in the middle. It looks good alone, and next to a watch.\n\nThe lock has three places.", tags: ["chain", "everyday", "gift"], featured: true, answers: { ...plated, stone: "Cubic zirconia", measurements: "15 to 18 cm" }, goesWith: ["Plain Band Ring", "Coin Charm Necklace"] },
    { name: "Halo Stud Earrings", category: "earrings", price: 4900, colors: [silver, gold], images: [photo("1588444650733-d0767b753fc8"), photo("1588444650700-fd887f15a9e7")], short: "One bright stone, with a ring of small ones.", text: "The classic pair for people who own only one pair. A round stone, and a circle of small stones that makes it look larger.\n\nThey come in a small box, ready to give.", tags: ["studs", "gift", "everyday"], featured: true, answers: { material: "Sterling silver", stone: "Cubic zirconia", "stone-weight": "1 carat each", measurements: "9 mm wide", care }, goesWith: ["Solitaire Ring", "Crystal Wave Bangle"] },
    { name: "Crystal Wave Bangle", category: "bracelets", price: 4400, colors: [gold, silver], images: [photo("1655707063513-a08dad26440e"), near("1655707063513-a08dad26440e", 0.55, 0.5, 1.7)], short: "Two lines that cross like water.", text: "A slim bangle with one smooth line and one line of small stones. A fine chain keeps it safe on your arm.\n\nIt opens at the side.", tags: ["bangles", "stones", "party"], featured: true, answers: { ...plated, stone: "Cubic zirconia", measurements: "58 mm wide inside" }, goesWith: ["Halo Stud Earrings"] },
    { name: "Coin Charm Necklace", category: "necklaces", price: 3900, colors: [gold, silver], images: [photo("1717282924526-07a7373bb142"), photo("1717282924908-1c0262e4b136")], short: "Small coins on a fine chain.", text: "Three small coins, each with its own pattern. The chain can be worn at the neck or a little lower.\n\nIt sits well over a plain shirt, and it likes company: add a second chain.", tags: ["chain", "everyday", "gift"], featured: true, label: "New", answers: { ...plated, measurements: "Chain 40 to 45 cm, coins 10 mm", weight: "6 g" }, goesWith: ["Classic Golden Hoops", "Blue Eye Bracelet"] },
    { name: "Festive Pearl Necklace", category: "necklaces", price: 11900, images: [photo("1721103418312-b0057a8c31c2"), near("1721103418312-b0057a8c31c2", 0.5, 0.75)], short: "Rows of small pearls and a round pendant.", text: "A golden necklace with a pearl on every point, and a pendant that ends in small pearls. Made for a mehndi, a nikah or the first Eid in a new family.\n\nThe cord at the back fits every neck.", tags: ["pearl", "wedding", "gold"], featured: true, label: "New", stock: 4, answers: { ...plated, stone: "Pearl", measurements: "Pendant 5 cm, cord can be adjusted", weight: "52 g" }, photoStory: [{ image: closeUp("1721103418312-b0057a8c31c2", 0.5, 0.78, 1.7, "4:5"), title: "A pearl on every point", text: "The pendant has a small stone in the middle and a row of pearls below it. They move a little when you walk." }], goesWith: ["Golden Bangle Set", "Red Stone Flower Studs"] },
    { name: "Solitaire Ring", category: "rings", price: 6900, sizes: rings, colors: [gold, silver], images: [photo("1713950920412-97799efdf870"), near("1713950920412-97799efdf870", 0.6, 0.6, 2)], short: "One bright stone. Nothing else is needed.", text: "A square stone on a thin band, with a row of small stones on both sides. It is a ring for a question, or for yourself.\n\nWe can engrave a few letters on the inside.", tags: ["stones", "gift", "engraving"], featured: true, label: "New", answers: { ...plated, stone: "Cubic zirconia", "stone-weight": "0.8 carat", measurements: "Band 2 mm, stone 6 mm" }, personalText: engraving(12), goesWith: ["Halo Stud Earrings", "Plain Band Ring"] }
  ],
  collections: [
    { name: "Gold tones", slug: "gold-tones", description: "Warm and bright, from thin hoops to full sets.", image: photo("1626122780071-c09d403b8e32"), products: ["Classic Golden Hoops", "Coin Charm Necklace", "Golden Bangle Set", "Chunky Chain Bracelet", "Plain Band Ring", "Festive Pearl Necklace"] },
    { name: "Silver tones", slug: "silver-tones", description: "Cool, clear and easy to wear.", image: photo("1665159882377-385d68d2bdff"), products: ["Halo Stud Earrings", "Silver Chandelier Earrings", "Crystal Wave Bangle", "Plain Band Ring", "Solitaire Ring"] },
    { name: "Rose tones", slug: "rose-tones", description: "Soft and warm on every skin.", image: photo("1629224316810-9d8805b95e76"), products: ["Rosy Crystal Bangles", "Rosy Drop Earrings", "Two Row Bracelet", "Classic Golden Hoops"] },
    { name: "For the wedding", slug: "for-the-wedding", description: "Full sets and bright stones, for the bride and her sisters.", image: photo("1742627032795-1dfb552448ce"), products: ["Festive Pearl Necklace", "Leaf Necklace Set", "Lace Necklace Set", "Golden Bangle Set", "Crystal Leaf Earrings", "Red Stone Flower Studs"] },
    { name: "Gifts", slug: "gifts", description: "Small boxes that make somebody very quiet for a moment.", image: photo("1630019680362-af0477180c02"), products: ["Halo Stud Earrings", "Heart Duo Ring", "Blue Eye Bracelet", "Coin Charm Necklace", "Plain Band Ring", "Blossom Open Ring"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1633934542430-0905ccb5f050"), width: 2500, height: 2000 },
        alt: "Two hands with thin golden rings, a fine necklace and a white shirt",
        focal: { x: 50, y: 45 },
        photo: "right",
        ratio: "40_60",
        ground: "#f6f2e9",
        eyebrow: "New pieces",
        heading: "Worn every day, kept for years",
        description: "Fine rings, light chains and small stones, for all the days between the big ones.",
        button: ["Shop rings", toCategory("Rings")],
        second: ["Find a gift", toCollection("Gifts")]
      },
      look
    ),
  home: [
    promises("light", ["Metal and stone named for every piece", "shield"], ["A ring size guide", "heart"], ["Engraving on chosen pieces", "star"], ["Pay when it arrives", "cash"]),
    categories("Shop by piece"),
    favourites("Our favourites", "The pieces that we wear ourselves"),
    needs(
      "Shop by metal",
      "round",
      ["Gold tones", toCollection("Gold tones"), near("1631982681280-8ca46226a5c9", 0.55, 0.5, 1.5)],
      ["Silver tones", toCollection("Silver tones"), near("1588444650700-fd887f15a9e7", 0.5, 0.5, 1)],
      ["Rose tones", toCollection("Rose tones"), near("1629224316810-9d8805b95e76", 0.5, 0.5, 1.2)]
    ),
    shopTheLook("Wear them together", "Three fine pieces, one calm look", photo("1633934542430-0905ccb5f050"), 1.25, [{ product: "Coin Charm Necklace", x: 48, y: 30 }, { product: "Plain Band Ring", x: 62, y: 68 }, { product: "Blue Eye Bracelet", x: 16, y: 82 }]),
    onSale("For less, for a short time"),
    story({ title: "Small things, made with patience", subtitle: "Our story", text: "A good piece of jewellery is quiet. It does not pinch, it does not catch in your sleeve, and it looks right with everything you own.\n\nThat is how we choose. We wear a piece for a while before it comes into the shop.", image: photo("1638719802048-a6032d33c5e9"), button: "Read more about us", link: toPage("About us"), side: "left" }),
    needs(
      "A gift for somebody",
      "tall",
      ["For the bride", toCollection("For the wedding"), photo("1742627032795-1dfb552448ce")],
      ["With a name on it", toCategory("Rings"), photo("1589207212797-cfd546dea0fe")],
      ["For a first pair", toCategory("Earrings"), photo("1588444650733-d0767b753fc8")],
      ["For every day", toCollection("Gifts"), photo("1721206624492-3d05631471ea")]
    ),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New pieces, before everybody else", "One short email from time to time. No more.")
  ],
  pages: [
    {
      title: "About us",
      slug: "about-us",
      excerpt: "Small things, made with patience.",
      content: "A good piece of jewellery is quiet. It does not pinch, it does not catch in your sleeve, and it looks right with everything you own.\n\nThat is how we choose. We wear a piece for a while before it comes into the shop. And we write down what it is made of, in plain words: which metal, which stone, how large and how heavy.\n\nDo you look for a gift and you are not sure? Write to us. A person answers, not a machine."
    },
    {
      title: "Find your ring size",
      slug: "find-your-ring-size",
      excerpt: "Two easy ways, with things you have at home.",
      content: "## With a ring that fits\n\n- Take a ring that fits the same finger.\n- Measure the inside, from edge to edge, in millimetres.\n- Compare it with the ring size guide on the product page.\n\n## With a strip of paper\n\n- Cut a thin strip of paper and put it around your finger.\n- Mark the place where the ends meet, and measure the length.\n- Compare it with \"Around the finger\" in the guide.\n\n## Three small tips\n\n- Measure in the evening. Fingers are a little larger then.\n- The ring must pass the knuckle. If it is much wider, choose a size between the two.\n- Wide rings feel tighter. Take the larger size."
    },
    {
      title: "Care for your jewellery",
      slug: "care-for-your-jewellery",
      excerpt: "Last on, first off. That is the whole secret.",
      content: "## Every day\n\n- Put it on last, after cream and perfume.\n- Take it off first, before you wash, swim or sleep.\n- Wipe it with a soft, dry cloth in the evening.\n\n## Where it sleeps\n\n- Keep every piece alone, in its box or in a small bag. Metal scratches metal.\n- Close the chains, and they do not knot.\n\n## Silver\n\n- Silver gets darker in the air. That is normal, and it is not damage.\n- A silver cloth makes it bright again.\n\n## Gold plated pieces\n\n- The gold is a thin layer. Do not rub it hard, and do not use a silver bath.\n- Pearls and glued stones do not like water at all."
    }
  ],
  faqs: [
    ["How do I find my ring size?", "Every ring has a size guide on its page. The page \"Find your ring size\" shows two easy ways to measure at home.", "products"],
    ["What are the pieces made of?", "Every product page names the metal and the stone. If you want to know more about a piece, write to us before you buy.", "products"],
    ["Can you engrave a name?", "Yes, on the pieces that have a field for it. Please check the letters twice: we engrave exactly what you write.", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Jewellery",
    soldOut: "Lace Necklace Set",
    sale: { name: "Small box week", percent: 20, collection: { name: "Small box week", slug: "small-box-week", description: "Six pieces for less, until the end of the week.", image: photo("1684065265436-b4de79e0cae6"), products: ["Classic Golden Hoops", "Heart Duo Ring", "Two Row Bracelet", "Red Stone Flower Studs", "Chunky Chain Bracelet", "Blue Stone Signet Ring"] } },
    reviews: [
      ["Solitaire Ring", 5, "She said yes", "I sent a photo of an old ring, and they helped me with the size. It fits."],
      ["Solitaire Ring", 5, "Looks like a real one", "Very bright, and the band is thin and pretty. The engraving is neat."],
      ["Solitaire Ring", 4, "Lovely, take your normal size", "I took one size more and had to change it. The ring itself is perfect."],
      ["Festive Pearl Necklace", 5, "I wore it at my nikah", "Everybody asked about it. It looks much more expensive than it is."],
      ["Festive Pearl Necklace", 5, "Beautiful pearls", "The pendant is heavy enough to stay in place. Well packed too."],
      ["Coin Charm Necklace", 5, "My everyday necklace", "I have not taken it off for weeks. No colour on my skin."],
      ["Coin Charm Necklace", 4, "Pretty and light", "A little shorter than I thought, but it can be changed."],
      ["Halo Stud Earrings", 5, "Small box, big smile", "A birthday gift for my mother. She wears them every day."],
      ["Halo Stud Earrings", 5, "So bright", "They look bigger than nine millimetres, in a good way."],
      ["Classic Golden Hoops", 5, "Light as air", "I sleep with them. They close well."],
      ["Blue Eye Bracelet", 5, "Even nicer in real life", "The blue is deep and the chain is fine. I love it."],
      ["Crystal Wave Bangle", 5, "Elegant", "It looks great next to my watch. The small chain is a good idea."],
      ["Golden Bangle Set", 4, "A nice sound", "Six bangles, and they fit me well. Measure first."],
      ["Plain Band Ring", 5, "With our date inside", "Two rings, two dates. They wrote exactly what we asked for."],
      ["Crystal Leaf Earrings", 5, "For the walima", "They caught the light in every photo."]
    ],
    newReview: ["Heart Duo Ring", 5, "One for me, one for my sister", "We wear one each. A sweet idea, and it came in a pretty box."],
    messages: [
      ["Can I see the set on video?", "Hello, could you send me a short video of the leaf necklace set? I need it for a wedding in January."],
      ["Ring size as a surprise", "Salam, I want to buy the solitaire ring as a surprise. How can I find out the size without asking?"]
    ],
    faqs: [
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
      ["What if the ring does not fit?", "Ask for an exchange within seven days. Engraved rings are made for you, so please measure first.", "returns"]
    ]
  }
};
