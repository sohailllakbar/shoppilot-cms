import { splitHero } from "./heroes.js";
import { categories, closeUp, needs, newest, newsletter, onSale, photo, promises, questions, reviews, story, toCategory, toCollection, toPage } from "./parts.js";
import type { ShopKit } from "./types.js";

const near = (id: string, x: number, y: number, zoom = 1.6) => closeUp(id, x, y, zoom, "1:1");
const phones = ["Android", "iPhone"];
const everything = ["Android", "iPhone", "Windows", "Mac"];
const cable = "Charging cable, USB-C\nSmall guide";

export const electronics: ShopKit = {
  type: "electronics",
  look: "bold",
  colours: { primary: "#1238d6", secondary: "#0a0a0a" },
  tagline: "Good sound, full batteries",
  description: "Earbuds, headphones, speakers, watches and power. With the numbers that count.",
  metaDescription: "Earbuds, headphones, speakers, watches and chargers, with battery life, connection and what is in the box, in clear words.",
  categories: [
    { key: "earbuds", name: "Earbuds", description: "Small, light, and gone in your pocket.", image: photo("1655560378428-7605bda51749") },
    { key: "headphones", name: "Headphones", description: "Close your eyes, and the room is yours.", image: photo("1693621947585-7b7d94149af4") },
    { key: "speakers", name: "Speakers", description: "For the kitchen, the garden and the beach.", image: photo("1582978571763-2d039e56f0c3") },
    { key: "watches", name: "Watches", description: "Time, steps and messages on your wrist.", image: photo("1660844817855-3ecc7ef21f12") },
    { key: "power", name: "Power and cables", description: "So that nothing stops in the middle.", image: photo("1572721546624-05bf65ad7679") }
  ],
  products: [
    { name: "White USB Cable", category: "power", price: 650, images: [photo("1492107376256-4026437926cd"), near("1492107376256-4026437926cd", 0.5, 0.4)], short: "A plain cable that does its job.", text: "One metre long, soft and strong at the ends, where other cables break first.", tags: ["cable"], answers: { highlight: "1 metre", power: "12 W", connection: ["USB-C"], "works-with": ["Android"], "in-the-box": "One cable\nA small band to roll it up" } },
    { name: "Step Band", category: "watches", price: 3900, images: [photo("1575311373937-040b8e1fd5b6"), near("1575311373937-040b8e1fd5b6", 0.4, 0.4)], short: "It counts your steps, and you forget that you wear it.", text: "A thin band with a bright screen. It shows the time, your steps and who is calling.\n\nYou charge it about every two weeks.", tags: ["sport", "small"], answers: { highlight: "14 nights with one charge", battery: "About two weeks", charging: "Magnet, full in 2 hours", connection: ["Bluetooth"], "works-with": phones, "water-protection": "IP67 (short time under water)", "size-and-weight": "4.7 × 1.8 × 1.2 cm, 22 g", "in-the-box": "One band\nCharging cable with a magnet\nSmall guide" } },
    { name: "Red Stage Headphones", category: "headphones", price: 5400, images: [photo("1652383919512-52a1a7f82122"), near("1652383919512-52a1a7f82122", 0.5, 0.6)], short: "Black outside, red inside, loud when you want.", text: "Strong bass for the gym and for the bus. They fold into a small ball for your bag.\n\nA cable is in the box, for the day you forget to charge them.", tags: ["bass", "sport"], answers: { highlight: "20 hours of music", battery: "20 hours", charging: "USB-C, full in 2 hours", connection: ["Bluetooth", "3.5 mm cable"], "works-with": everything, "size-and-weight": "18 × 17 × 8 cm, 210 g", "in-the-box": `Headphones\n3.5 mm cable\n${cable}` } },
    { name: "Tall Room Speaker", category: "speakers", price: 12900, images: [photo("1507878566509-a0dbe19677a5"), near("1507878566509-a0dbe19677a5", 0.45, 0.65)], short: "It fills a room and still looks calm.", text: "Sound to all sides, so it does not matter where you sit. Put two of them together for left and right.\n\nIt also has a battery, for the evening on the roof.", tags: ["loud", "home"], stock: 0, answers: { highlight: "30 W of sound", battery: "12 hours", charging: "USB-C, full in 3 hours", power: "30 W", connection: ["Bluetooth", "Wi-Fi"], "works-with": everything, "water-protection": "IPX4 (rain and sweat)", "size-and-weight": "12 × 12 × 19 cm, 1.1 kg", "in-the-box": `Speaker\n${cable}` } },
    { name: "Copper Case Earbuds", category: "earbuds", price: 7900, images: [photo("1578319439584-104c94d37305"), near("1578319439584-104c94d37305", 0.55, 0.5)], short: "They hush the street, so you hear the song.", text: "Small microphones listen to the noise around you and take it away. Touch the side, and you hear the world again.\n\nThree sizes of soft tips are in the box.", tags: ["quiet", "small"], answers: { highlight: "24 hours with the case", battery: "6 hours, 24 hours with the case", charging: "USB-C, full in 90 minutes", connection: ["Bluetooth"], "works-with": everything, "water-protection": "IPX4 (rain and sweat)", "size-and-weight": "8 × 3 × 5 cm, 77 g", "in-the-box": `Two earbuds and the case\nSoft tips in three sizes\n${cable}` } },
    { name: "Round Sport Watch", category: "watches", price: 8900, images: [photo("1632794716789-42d9995fb5b6"), near("1632794716789-42d9995fb5b6", 0.52, 0.6)], short: "Looks like a watch, thinks like a phone.", text: "A round screen that you can read in the sun. It shows your way, your steps and the weather.\n\nIt has twenty kinds of sport inside, from walking to cricket.", tags: ["sport"], answers: { highlight: "7 nights with one charge", battery: "About one week", charging: "Magnet, full in 2 hours", connection: ["Bluetooth"], "works-with": phones, "water-protection": "IP67 (short time under water)", "size-and-weight": "4.6 cm wide, 1.1 cm high, 48 g", "in-the-box": "Watch and band\nCharging cable with a magnet\nSmall guide" } },
    { name: "Strap Speaker", category: "speakers", price: 5900, images: [photo("1547052178-7f2c5a20c332"), near("1547052178-7f2c5a20c332", 0.4, 0.5)], short: "Hang it on the bag, the tree or the shower.", text: "As big as your hand, and much louder than you think. The strap is soft and strong.\n\nWater does not hurt it, so take it to the pool.", tags: ["small", "outside"], featured: true, answers: { highlight: "10 hours of music", battery: "10 hours", charging: "USB-C, full in 2 hours", power: "8 W", connection: ["Bluetooth"], "works-with": everything, "water-protection": "IP67 (short time under water)", "size-and-weight": "14 × 9 × 5 cm, 320 g", "in-the-box": `Speaker with strap\n${cable}` }, goesWith: ["Silver Power Bank"] },
    { name: "Quiet Headphones", category: "headphones", price: 11900, images: [photo("1546435770-a3e426bf472b"), near("1546435770-a3e426bf472b", 0.5, 0.45)], short: "For open offices and long flights.", text: "They take away the low noise: the engine, the fan, the people behind you. The cushions are soft, also with glasses.\n\nYou can connect them to your laptop and your phone at once.", tags: ["quiet", "work"], featured: true, answers: { highlight: "30 hours of music", battery: "30 hours", charging: "USB-C, full in 2 hours", connection: ["Bluetooth", "3.5 mm cable"], "works-with": everything, "size-and-weight": "19 × 17 × 8 cm, 250 g", "in-the-box": `Headphones\nHard case\n3.5 mm cable\n${cable}` }, goesWith: ["Four in One Cable"] },
    { name: "Silver Power Bank", category: "power", price: 3900, images: [photo("1586253634019-c77872f966f0"), near("1586253634019-c77872f966f0", 0.4, 0.55)], short: "Your phone, full again two times.", text: "A flat metal body that fits into a jacket. Two phones can charge at the same time.\n\nFour small lights show how much is left.", tags: ["travel"], featured: true, answers: { highlight: "Two full charges", battery: "10,000 mAh", charging: "USB-C, full in 4 hours", power: "20 W", connection: ["USB-C"], "works-with": phones, "size-and-weight": "14 × 7 × 1.4 cm, 230 g", "in-the-box": `Power bank\n${cable}` }, goesWith: ["Four in One Cable"] },
    { name: "Pebble Earbuds", category: "earbuds", price: 6900, images: [photo("1667178173387-7e0cb51c0b4f"), near("1667178173387-7e0cb51c0b4f", 0.45, 0.5)], short: "Smooth like a stone from the river.", text: "The case is round and feels good in the hand. The earbuds sit deep and do not fall out, also when you run.", tags: ["sport", "small"], featured: true, answers: { highlight: "28 hours with the case", battery: "7 hours, 28 hours with the case", charging: "USB-C, full in 90 minutes", connection: ["Bluetooth"], "works-with": everything, "water-protection": "IPX4 (rain and sweat)", "size-and-weight": "6 × 5 × 3 cm, 52 g", "in-the-box": `Two earbuds and the case\nSoft tips in three sizes\n${cable}` }, goesWith: ["Step Band"] },
    { name: "Four in One Cable", category: "power", price: 1200, images: [photo("1572721546624-05bf65ad7679"), near("1572721546624-05bf65ad7679", 0.5, 0.35)], short: "One cable for everybody at the table.", text: "Three ends for three kinds of phones. The outside is woven, so it does not get knots.\n\nIt lives in the car, and nobody asks for a cable any more.", tags: ["cable", "travel"], featured: true, label: "New", answers: { highlight: "Fits almost every phone", power: "15 W", connection: ["USB-C", "Lightning"], "works-with": phones, "size-and-weight": "1.2 m long, 40 g", "in-the-box": "One cable" }, goesWith: ["Silver Power Bank"] },
    { name: "Night Headphones", category: "headphones", price: 14900, images: [photo("1599669454699-248893623440"), near("1599669454699-248893623440", 0.5, 0.6)], short: "All black, all music.", text: "Large cushions, deep sound and no lights that blink. They are made for one thing: a whole album, from the first song to the last.", tags: ["music", "home"], featured: true, label: "New", answers: { highlight: "40 hours of music", battery: "40 hours", charging: "USB-C, 10 minutes for 4 hours", connection: ["Bluetooth", "3.5 mm cable"], "works-with": everything, "size-and-weight": "19 × 18 × 8 cm, 270 g", "in-the-box": `Headphones\nSoft bag\n3.5 mm cable\n${cable}` }, goesWith: ["Cube Speaker"] },
    { name: "Everyday Watch", category: "watches", price: 9900, images: [photo("1660844817855-3ecc7ef21f12"), near("1660844817855-3ecc7ef21f12", 0.52, 0.5)], short: "Clear screen, soft band, no drama.", text: "Large numbers that you can read without glasses. It tells you who is calling, wakes you softly, and counts your steps.\n\nThe band can be changed in ten seconds.", tags: ["everyday"], featured: true, label: "New", answers: { highlight: "5 nights with one charge", battery: "About five nights", charging: "Magnet, full in 90 minutes", connection: ["Bluetooth"], "works-with": phones, "water-protection": "IP67 (short time under water)", "size-and-weight": "4.2 × 3.6 × 1 cm, 36 g", "in-the-box": "Watch and band\nCharging cable with a magnet\nSmall guide" }, goesWith: ["Pocket Earbuds"] },
    { name: "Cube Speaker", category: "speakers", price: 4900, images: [photo("1582978571763-2d039e56f0c3"), near("1582978571763-2d039e56f0c3", 0.45, 0.55)], short: "Small enough for a book shelf.", text: "A white cube with a leather loop. Voices sound clear, so it is good for music, news and long phone calls.", tags: ["small", "home"], featured: true, label: "New", answers: { highlight: "12 hours of music", battery: "12 hours", charging: "USB-C, full in 2 hours", power: "5 W", connection: ["Bluetooth"], "works-with": everything, "water-protection": "None", "size-and-weight": "8 × 8 × 4 cm, 210 g", "in-the-box": `Speaker\n${cable}` }, goesWith: ["Four in One Cable"] },
    { name: "Sage Studio Headphones", category: "headphones", price: 12900, images: [photo("1693621947585-7b7d94149af4"), near("1693621947585-7b7d94149af4", 0.42, 0.5)], short: "Soft green, strong sound.", text: "Big cushions that go around the ear and not on it. You can wear them for hours, and they do not press.\n\nThe arms turn, so you can listen with one ear only.", tags: ["music", "work"], featured: true, label: "New", answers: { highlight: "35 hours of music", battery: "35 hours", charging: "USB-C, full in 2 hours", connection: ["Bluetooth", "3.5 mm cable"], "works-with": everything, "size-and-weight": "20 × 18 × 9 cm, 260 g", "in-the-box": `Headphones\nSoft bag\n3.5 mm cable\n${cable}` }, goesWith: ["Cube Speaker"] },
    { name: "Pocket Earbuds", category: "earbuds", price: 5900, images: [photo("1655560378428-7605bda51749"), near("1655560378428-7605bda51749", 0.45, 0.55)], short: "Open the case, and the music plays.", text: "They connect before they are in your ears. The sound is warm, and people hear you clearly when you call.\n\nThe case is flat, so it fits into the small pocket of your jeans.", tags: ["everyday", "small"], featured: true, label: "New", answers: { highlight: "32 hours with the case", battery: "8 hours, 32 hours with the case", charging: "USB-C, 10 minutes for 1 hour", connection: ["Bluetooth"], "works-with": everything, "water-protection": "IPX4 (rain and sweat)", "size-and-weight": "7 × 3 × 3 cm, 48 g", "in-the-box": `Two earbuds and the case\nSoft tips in three sizes\n${cable}` }, photoStory: [{ image: near("1655560378428-7605bda51749", 0.45, 0.55, 2.2), title: "Each one has its place", text: "Small magnets pull the earbuds into the case, so they charge every time you put them away." }], goesWith: ["Silver Power Bank", "Everyday Watch"] },
    { name: "Sunny Day Headphones", category: "headphones", price: 9900, images: [photo("1505740420928-5e560c06d30e"), photo("1505740106531-4243f3831c78")], short: "Light on your head, heavy on the bass.", text: "Our most loved pair. They are light, they fold, and they are ready again after ten minutes at the plug.\n\nFor the bus, the kitchen and the long way home.", tags: ["music", "everyday"], featured: true, label: "New", answers: { highlight: "25 hours of music", battery: "25 hours", charging: "USB-C, 10 minutes for 3 hours", connection: ["Bluetooth", "3.5 mm cable"], "works-with": everything, "size-and-weight": "18 × 17 × 7 cm, 215 g", "in-the-box": `Headphones\nSoft bag\n3.5 mm cable\n${cable}` }, photoStory: [{ image: photo("1505740106531-4243f3831c78"), title: "Soft where it counts", text: "Thick cushions around the ears, and a soft band on top. You forget that you wear them." }], goesWith: ["Four in One Cable", "Strap Speaker"] }
  ],
  collections: [
    { name: "For sport", slug: "for-sport", description: "Rain, sweat and speed are no problem.", image: photo("1770177359859-438458e807d7"), products: ["Pebble Earbuds", "Pocket Earbuds", "Step Band", "Round Sport Watch", "Strap Speaker"] },
    { name: "For work", slug: "for-work", description: "Quiet in the ears, clear on the phone.", image: photo("1546435770-a3e426bf472b"), products: ["Quiet Headphones", "Sage Studio Headphones", "Pocket Earbuds", "Everyday Watch", "Four in One Cable"] },
    { name: "For the road", slug: "for-the-road", description: "Small things that keep you going.", image: photo("1586253634019-c77872f966f0"), products: ["Silver Power Bank", "Four in One Cable", "Sunny Day Headphones", "Strap Speaker", "Copper Case Earbuds"] }
  ],
  hero: (look) =>
    splitHero(
      {
        image: { url: photo("1505740420928-5e560c06d30e"), width: 5760, height: 3840 },
        alt: "Black headphones on a bright yellow ground",
        focal: { x: 72, y: 50 },
        photo: "right",
        ground: "#ffcd05",
        eyebrow: "Sunny Day Headphones",
        heading: "25 hours of music. One charge.",
        description: "Light, soft and ready again after ten minutes at the plug.",
        button: ["See the headphones", toCategory("Headphones")],
        second: ["Which one is right?", toPage("Which one is right for me?")]
      },
      look
    ),
  home: [
    promises("dark", ["The numbers that count", "star"], ["What is in the box", "gift"], ["Pay when it arrives", "cash"], ["A person answers your questions", "chat"]),
    categories("Shop by category"),
    newest("New in the shop"),
    needs("Where do you listen?", "tall", ["On the run", toCollection("For sport"), photo("1770177359859-438458e807d7")], ["At work", toCollection("For work"), photo("1546435770-a3e426bf472b")], ["At home", toCategory("Speakers"), photo("1582978571763-2d039e56f0c3")], ["On the road", toCollection("For the road"), photo("1586253634019-c77872f966f0")]),
    story({ title: "No numbers without a meaning", subtitle: "How we choose", text: "\"40 mm neodymium drivers\" does not tell you if you like the sound. \"25 hours of music\" does tell you something.\n\nSo we write down what helps you: how long it runs, what it works with, and what is in the box.", image: photo("1599669454699-248893623440"), button: "Which one is right?", link: toPage("Which one is right for me?"), tone: "dark", side: "left" }),
    onSale("On sale now"),
    reviews("What customers say"),
    questions("Good to know"),
    newsletter("New devices, before everybody else", "One short email from time to time. No more.")
  ],
  pages: [
    { title: "About us", slug: "about-us", excerpt: "Good sound, full batteries.", content: "We like good devices, and we do not like long lists of numbers that nobody understands.\n\nSo every product page starts with the one number that counts: how many hours, how many charges. Below it you find everything else, if you want to know more.\n\nWe also write down what is in the box, and what is not. Nobody likes to open a present and miss a cable.\n\nIf you are not sure if something works with your phone, write to us. A person answers, not a machine." },
    { title: "Which one is right for me?", slug: "which-one-is-right-for-me", excerpt: "Three questions, and you know.", content: "## Earbuds or headphones?\n\n- You move a lot, or you want something for your pocket: take earbuds.\n- You listen for hours, or you wear glasses: headphones around the ear do not press.\n- You sit in a loud place: look for the word \"quiet\" in the name or the text.\n\n## How long should the battery last?\n\n- For the way to work, 5 hours are enough.\n- For a long journey, look for 20 hours or more.\n- With earbuds, count the hours with the case.\n\n## Does it work with my phone?\n\n- Bluetooth works with every phone of the last years.\n- For cables, look at the hole in your phone: USB-C is round at both sides, Lightning is small and flat.\n- Not sure? Send us a photo of it." },
    { title: "Care for your battery", slug: "care-for-your-battery", excerpt: "Four habits, and it stays strong for longer.", content: "## Good habits\n\n- Do not wait until it is empty. Charge it when it is at a quarter.\n- Take it off the plug when it is full.\n- Keep it away from heat. A car in the sun is the worst place.\n- If you do not use it for some months, leave it half full.\n\n## Please note\n\n- Never open a battery, and never use one that is bent or thick.\n- Do not throw old devices into the normal rubbish. Bring them to a place that collects electronics." }
  ],
  faqs: [
    ["Does it work with my phone?", "Every product page says what it works with. If you are not sure, send us the name of your phone.", "products"],
    ["What is in the box?", "You find the list on every product page, under \"In the box\".", "products"],
    ["How do I connect it?", "Switch it on, open Bluetooth on your phone, and touch its name. A small guide is in the box.", "products"],
    ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "payments"]
  ],
  demo: {
    name: "Demo Electronics",
    soldOut: "Tall Room Speaker",
    answers: { warranty: "12 months" },
    sale: { name: "Loud week", percent: 25, collection: { name: "Loud week", slug: "loud-week", description: "Six devices for less, until the end of the week.", image: photo("1652383919512-52a1a7f82122"), products: ["Red Stage Headphones", "Copper Case Earbuds", "Step Band", "Round Sport Watch", "White USB Cable", "Strap Speaker"] } },
    reviews: [
      ["Sunny Day Headphones", 5, "Ten minutes really work", "I forgot to charge them, had breakfast, and they lasted the whole day."],
      ["Sunny Day Headphones", 5, "Light and loud", "I wear them for hours and forget them."],
      ["Sunny Day Headphones", 4, "Great for the price", "In the wind you hear a little noise. Everything else is very good."],
      ["Pocket Earbuds", 5, "They fit into my jeans", "At last a flat case. The calls are clear too."],
      ["Pocket Earbuds", 4, "Good sound", "The small tips were right for me. I had to try all three."],
      ["Sage Studio Headphones", 5, "The colour is so nice", "Everybody in the office asks about them."],
      ["Night Headphones", 5, "Music, nothing else", "I hear things in old songs that I never heard before."],
      ["Quiet Headphones", 5, "My office is quiet now", "Two children at home, and I can work."],
      ["Cube Speaker", 5, "Small and clear", "It stands in the kitchen, and we use it every day."],
      ["Everyday Watch", 4, "Easy to read", "Large numbers. My father has one too now."],
      ["Four in One Cable", 5, "Never again a wrong cable", "It lives in the car."],
      ["Silver Power Bank", 5, "Two full charges", "As they say. My phone was full two times."]
    ],
    newReview: ["Strap Speaker", 5, "In the shower every day", "It hangs there, gets wet, and still plays."],
    messages: [
      ["Does it work with my old phone?", "Hello, I have a phone from 2017. Will the pocket earbuds work with it?"],
      ["Ten pairs for our school", "Salam, we need ten headphones with a cable for our computer room. Can you make a price?"]
    ],
    faqs: [
      ["What if it stops working?", "All devices in this demo shop have 12 months of warranty. Write to us with your order number.", "returns"],
      ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"]
    ]
  }
};
