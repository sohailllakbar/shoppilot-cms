/**
 * What is in the demo shop. The photos are free Unsplash photos (unsplash.com/license), loaded from
 * Unsplash and not kept here. Names, reviews and orders are made up.
 */
const photo = (id: string) => `https://images.unsplash.com/photo-${id}`;

/** A close-up of the same photo, as the second one: where to look, in parts of its width and height, and how near. */
const closeUp = (id: string, x: number, y: number, zoom = 2) => `${photo(id)}?fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${zoom}&ar=3:4`;

export const wear = ["S", "M", "L", "XL"];
export const suits = ["38", "40", "42", "44"];
export const heels = ["36", "37", "38", "39", "40"];
export const shoes = ["40", "41", "42", "43", "44"];

export const categories = [
  { key: "eastern", name: "Eastern wear", description: "Festive and formal pieces for weddings, Eid and family dinners.", image: photo("1617627143750-d86bc21e42bb") },
  { key: "women", name: "Women", description: "Dresses, tops and trousers for every day.", image: photo("1585487000160-6ebcfceb0d03") },
  { key: "men", name: "Men", description: "Shirts, suits and easy trousers.", image: photo("1621072156002-e2fccdc0b176") },
  { key: "shoes", name: "Shoes and bags", description: "The last piece of the outfit.", image: photo("1543163521-1bf539c55dd2") }
];

export type DemoProduct = {
  name: string;
  category: string;
  price: number;
  sizes?: string[];
  colors?: Array<[name: string, hex: string]>;
  images: string[];
  short: string;
  text: string;
  tags: string[];
  featured?: true;
  label?: string;
  /** Pieces of each size. */
  stock?: number;
};

export const products: DemoProduct[] = [
  { name: "Green Suede Brogues", category: "shoes", price: 9900, sizes: shoes, images: [photo("1560343090-f0409e92791a"), closeUp("1560343090-f0409e92791a", 0.4, 0.55)], short: "Soft suede with a stitched leather sole.", text: "A classic brogue in deep green suede. The leather sole is stitched, so a shoemaker can replace it.\n\nBrush the suede when it is dry, and keep it away from rain.", tags: ["men", "leather", "formal"] },
  { name: "Dotted Chambray Shirt", category: "men", price: 3990, sizes: wear, images: [photo("1596755094514-f87e34085b2c"), closeUp("1596755094514-f87e34085b2c", 0.5, 0.5)], short: "Light cotton with a small woven dot.", text: "A light cotton shirt for warm days. The dots are woven in, so they do not wash out.\n\nWash cold with similar colours.", tags: ["shirt", "cotton", "casual"] },
  { name: "Crochet Shoulder Wrap", category: "women", price: 3790, images: [photo("1434389677669-e08b4cac3105"), closeUp("1434389677669-e08b4cac3105", 0.5, 0.6)], short: "Hand-finished cotton, one size for everybody.", text: "An open cotton wrap with a soft fringe. Wear it over a plain dress, or over jeans in the evening.\n\nWash by hand and dry flat.", tags: ["cotton", "winter"], stock: 9 },
  { name: "Easy Khaki Trousers", category: "men", price: 3690, sizes: wear, images: [photo("1473966968600-fa801b869a1a"), closeUp("1473966968600-fa801b869a1a", 0.5, 0.8, 2.2)], short: "Stretch cotton with a soft waistband.", text: "Trousers for travel and long days. A little stretch in the cotton keeps them in shape.\n\nMachine wash at 30 degrees.", tags: ["trousers", "cotton", "casual"] },
  { name: "Long Red Evening Dress", category: "women", price: 12900, sizes: wear, images: [photo("1595777457583-95e059d581b8"), closeUp("1595777457583-95e059d581b8", 0.5, 0.4, 2.4)], short: "A full skirt that moves with you.", text: "A floor-length dress with a fitted waist and a wide skirt. Fully lined.\n\nDry clean only.", tags: ["dress", "party", "formal"], stock: 2 },
  { name: "Canvas and Suede Sneakers", category: "shoes", price: 6990, sizes: shoes, images: [photo("1603808033192-082d6919d3e1"), closeUp("1603808033192-082d6919d3e1", 0.5, 0.6)], short: "Light, soft inside, easy to clean.", text: "A white sneaker with a sand-coloured suede toe. The inner sole comes out for washing.\n\nWipe with a damp cloth.", tags: ["sneakers", "casual"], featured: true },
  { name: "Denim Shirt Dress", category: "women", price: 5490, sizes: wear, images: [photo("1591369822096-ffd140ec948f"), closeUp("1591369822096-ffd140ec948f", 0.5, 0.35)], short: "Soft washed denim with two pockets.", text: "A shirt dress in light denim, already washed so it stays the same size. Buttons all the way down.\n\nWash inside out.", tags: ["dress", "denim", "casual"] },
  { name: "Floral Stiletto Heels", category: "shoes", price: 7490, sizes: heels, images: [photo("1543163521-1bf539c55dd2"), closeUp("1543163521-1bf539c55dd2", 0.45, 0.65)], short: "Printed satin on a slim heel.", text: "A pointed heel in printed satin. The inner sole is padded, for a long evening.\n\nHeel height: 10 cm.", tags: ["heels", "party"], featured: true },
  { name: "Blush Cargo Trousers", category: "women", price: 3990, sizes: wear, images: [photo("1594633312681-425c7b97ccd1"), closeUp("1594633312681-425c7b97ccd1", 0.5, 0.25)], short: "Flowing fabric, elastic waist, real pockets.", text: "Soft trousers that look good with heels and with sneakers. Elastic at the waist and the ankle.\n\nIron on low heat.", tags: ["trousers", "casual"] },
  { name: "White Linen Shirt", category: "men", price: 4490, sizes: wear, images: [photo("1621072156002-e2fccdc0b176"), closeUp("1621072156002-e2fccdc0b176", 0.5, 0.45)], short: "Pure linen for the hottest days.", text: "A clean white shirt in washed linen. It feels cool, and the small creases belong to it.\n\nMachine wash at 30 degrees, iron while damp.", tags: ["shirt", "linen", "summer"], featured: true },
  { name: "Embroidered White Shirt", category: "women", price: 4290, sizes: wear, images: [photo("1564257631407-4deb1f99d992"), closeUp("1564257631407-4deb1f99d992", 0.5, 0.4, 1.8)], short: "Small flowers, stitched by hand.", text: "A cotton shirt with coloured flowers over the front. Every piece is a little different.\n\nWash inside out, in cold water.", tags: ["shirt", "cotton", "embroidery"], featured: true },
  { name: "Formal Cotton Shirt", category: "men", price: 3890, sizes: wear, colors: [["Charcoal", "#3f4048"], ["Cream", "#e9e2d0"], ["Maroon", "#5b1a2b"]], images: [photo("1602810318383-e386cc2a3ccf"), closeUp("1602810318383-e386cc2a3ccf", 0.5, 0.5)], short: "Fine cotton in three calm colours.", text: "A shirt for the office and for dinner. The collar stays up without a tie.\n\nMachine wash at 40 degrees.", tags: ["shirt", "cotton", "formal"] },
  { name: "Red Floral Belted Dress", category: "women", price: 5990, sizes: wear, images: [photo("1572804013309-59a88b7e92f1"), closeUp("1572804013309-59a88b7e92f1", 0.5, 0.45, 2.4)], short: "Printed lawn with a woven belt.", text: "A bright dress in light printed lawn. The belt comes with it.\n\nWash cold, dry in the shade.", tags: ["dress", "lawn", "summer"], featured: true },
  { name: "Woven Leather Handbag", category: "shoes", price: 8900, images: [photo("1590874103328-eac38a683ce7")], short: "A top handle and a woven front.", text: "A firm bag with room for a phone, a purse and a small bottle. The long strap can be taken off.\n\nSize: 26 x 21 x 11 cm.", tags: ["bag", "leather"], stock: 0 },
  { name: "Checked Three Piece Suit", category: "men", price: 32900, sizes: suits, images: [photo("1594938298603-c8148c4dae35"), closeUp("1594938298603-c8148c4dae35", 0.5, 0.4)], short: "Jacket, waistcoat and trousers in blue check.", text: "A wool blend suit for weddings and big days. The trousers come long, so your tailor can finish them.\n\nDry clean only.", tags: ["suit", "wedding", "formal"], featured: true, stock: 3 },
  { name: "Maroon Corduroy Dress", category: "women", price: 6490, sizes: wear, images: [photo("1585487000160-6ebcfceb0d03"), closeUp("1585487000160-6ebcfceb0d03", 0.5, 0.35, 2.2)], short: "Fine corduroy, warm and light.", text: "A winter dress with small buttons and three-quarter sleeves. Wear it with boots or with flat shoes.\n\nWash inside out at 30 degrees.", tags: ["dress", "winter"], featured: true, label: "New" },
  { name: "Purple Silk Saree", category: "eastern", price: 18900, images: [photo("1610030469983-98e550d6193c"), closeUp("1610030469983-98e550d6193c", 0.5, 0.35, 2.6)], short: "Deep purple with a wide golden border.", text: "A soft silk saree with a woven border. The blouse piece is included, not stitched.\n\nLength: 5.5 metres. Dry clean only.", tags: ["silk", "wedding", "formal"], stock: 6 },
  { name: "Red and Gold Festive Saree", category: "eastern", price: 16500, images: [photo("1617627143750-d86bc21e42bb"), closeUp("1617627143750-d86bc21e42bb", 0.5, 0.6)], short: "Small golden motifs on bright red.", text: "Made for mehndi evenings. A light fabric with golden motifs and a contrast border.\n\nLength: 5.5 metres. Dry clean only.", tags: ["wedding", "party"], featured: true, label: "New", stock: 4 },
  { name: "Mint Gharara Set", category: "eastern", price: 28500, sizes: wear, images: [photo("1583391733956-3750e0ff4e8b"), closeUp("1583391733956-3750e0ff4e8b", 0.5, 0.75)], short: "Three pieces with a net dupatta.", text: "A long shirt, a wide gharara and a net dupatta with a fine golden edge. Fully lined.\n\nDry clean only.", tags: ["wedding", "embroidery", "formal"], featured: true, label: "New", stock: 3 }
];

export const collections = [
  { name: "Wedding season", slug: "wedding-season", description: "For the guest, the sister and the groom.", image: photo("1610030469983-98e550d6193c"), products: ["Mint Gharara Set", "Purple Silk Saree", "Red and Gold Festive Saree", "Checked Three Piece Suit", "Floral Stiletto Heels"] },
  { name: "Winter layers", slug: "winter-layers", description: "Warm colours and soft fabrics.", image: photo("1558769132-cb1aea458c5e"), products: ["Maroon Corduroy Dress", "Crochet Shoulder Wrap", "Easy Khaki Trousers", "Denim Shirt Dress", "Green Suede Brogues"] },
  { name: "White and light", slug: "white-and-light", description: "Linen and cotton for bright days.", image: photo("1490481651871-ab68de25d43d"), products: ["White Linen Shirt", "Embroidered White Shirt", "Crochet Shoulder Wrap", "Canvas and Suede Sneakers", "Blush Cargo Trousers"] }
];

/** Cheaper for the length of the demo, through a real sale. */
export const sale = { name: "End of season", percent: 25, collection: { name: "Season sale", slug: "season-sale", description: "Good things for less, until the end of the week.", image: photo("1445205170230-053b83016050"), products: ["Red Floral Belted Dress", "Blush Cargo Trousers", "Easy Khaki Trousers", "Floral Stiletto Heels", "Dotted Chambray Shirt", "Denim Shirt Dress"] } };

export const hero = { image: photo("1583391733956-3750e0ff4e8b"), alt: "A woman in a mint green gharara with a net dupatta, under trees" };
export const look = { image: photo("1583391733956-3750e0ff4e8b"), ratio: 0.8, points: [{ product: "Mint Gharara Set", x: 52, y: 44 }, { product: "Floral Stiletto Heels", x: 47, y: 90 }] };

export const people = ["Ayesha Khan", "Bilal Ahmed", "Hira Malik", "Usman Tariq", "Maryam Iqbal", "Zain Abbas", "Sadia Noor", "Hamza Sheikh", "Fatima Raza", "Imran Yousaf", "Noor Fatima", "Ali Haider"];
export const cities = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"];

export const reviews: Array<[product: string, rating: number, title: string, comment: string]> = [
  ["Mint Gharara Set", 5, "Everybody asked where it is from", "The colour is even softer than in the photo. I wore it to my sister's nikah."],
  ["Mint Gharara Set", 5, "Beautiful work", "The golden edge on the dupatta is fine and even. It came well packed."],
  ["Mint Gharara Set", 4, "Lovely, a little long", "I am 5'2, so my tailor made it shorter. Everything else is perfect."],
  ["Red and Gold Festive Saree", 5, "Perfect for mehndi", "Light enough to dance in. The red is bright and rich."],
  ["Purple Silk Saree", 5, "Looks expensive", "The border is the best part. My mother wants one too."],
  ["Maroon Corduroy Dress", 5, "My favourite this winter", "Warm, but not heavy. The size chart was right for me."],
  ["Maroon Corduroy Dress", 4, "Very comfortable", "Soft inside. I would love it in green as well."],
  ["Red Floral Belted Dress", 5, "So many compliments", "The belt makes it special. It arrived in three days."],
  ["Embroidered White Shirt", 5, "Small details, big effect", "Simple with jeans, and still something different."],
  ["White Linen Shirt", 5, "The best shirt for June", "Cool and light. I ordered a second one."],
  ["White Linen Shirt", 4, "Good quality", "It creases, as linen does. The fit is great."],
  ["Checked Three Piece Suit", 5, "Wore it at my wedding", "It fitted almost without a change. The waistcoat is a nice touch."],
  ["Canvas and Suede Sneakers", 5, "Comfortable from day one", "No blisters at all. They are easy to clean."],
  ["Floral Stiletto Heels", 4, "Pretty and stable", "High, but the padding helps. Take your normal size."],
  ["Denim Shirt Dress", 5, "I live in it", "Real pockets! The denim is soft."],
  ["Formal Cotton Shirt", 5, "Three colours, bought all three", "The collar stays in shape after ten washes."]
];

export const newReview: [product: string, rating: number, title: string, comment: string] = ["Blush Cargo Trousers", 5, "Great with heels", "The fabric falls beautifully. Delivery was quick too."];

export const messages: Array<[subject: string, message: string]> = [
  ["Can you stitch the blouse?", "Hello, I would like to order the purple saree. Can you stitch the blouse for me if I send my size?"],
  ["Delivery to Multan before Friday", "Salam, if I order the checked suit today, will it be in Multan before Friday?"]
];

export const faqs: Array<[question: string, answer: string, category: "orders" | "shipping" | "returns" | "products"]> = [
  ["How do I choose my size?", "Every product page has a size chart. Measure a piece that fits you well, and compare. If you are between two sizes, take the larger one.", "products"],
  ["How long does delivery take?", "Two to four working days in the big cities, and up to six in other places.", "shipping"],
  ["Can I pay when it arrives?", "Yes. Choose cash on delivery at the checkout.", "orders"],
  ["What if it does not fit?", "Ask for an exchange within seven days. The piece must be unworn, with its label.", "returns"]
];

export const about = {
  title: "About us",
  slug: "about-us",
  excerpt: "A small house for clothes that you keep.",
  content: "We choose every piece by hand: festive sets for the big evenings, and simple clothes for all the other days.\n\nBefore a piece comes into the shop, we wash it, wear it and look at every seam. What we would not wear ourselves, we do not sell.\n\nDo you have a question about a size or a colour? Write to us. A person answers, not a machine."
};

/** In centimetres. */
export const womenChart = { unit: "cm" as const, note: "Measured flat on a table, all around.", columns: ["Bust", "Waist", "Hip"], rows: [["S", "88", "72", "94"], ["M", "93", "77", "99"], ["L", "99", "83", "105"], ["XL", "106", "90", "112"]] };
export const menChart = { unit: "cm" as const, note: "Measured flat on a table, all around.", columns: ["Chest", "Waist", "Length"], rows: [["S", "100", "92", "72"], ["M", "106", "98", "74"], ["L", "112", "104", "76"], ["XL", "118", "110", "78"]] };
