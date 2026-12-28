import { describe, expect, it } from "vitest";
import { htmlToText, cutText } from "../../../admin/app/products/move-in/htmlText";
import { categoriesOf, findHere, moveProduct, newCategory, photosOf, photoToFetch, takenIn, withPhotos, type Moving } from "../../../admin/app/products/move-in/moveIn";
import { MoveStopped, runMove, type Outcome, type Send } from "../../../admin/app/products/move-in/runMove";
import { isOldShopFile, readOldShop } from "../../../admin/app/products/move-in/oldShopFile";
import { ApiClientError } from "../../../admin/app/lib/api";
import { exampleCsv } from "../../../admin/app/products/spreadsheet/productFile";
import type { Category, Product } from "../../../admin/app/products/types";
import { saveCostsSchema } from "../validations/earnings.validation.js";
import { createProductSchema } from "../validators/product.validation.js";

const now = new Date("2026-12-28T10:00:00Z");
const categoryId = "a".repeat(24);
const choices = { categoryId, pieces: 5, isHidden: false };
const read = (text: string, ...more: string[]) => readOldShop([text, ...more].map((each, index) => ({ name: `file-${index + 1}.csv`, text: each })), now);
const nothingTaken = () => takenIn([]);
const move = (text: string, ...more: string[]) => {
  const taken = nothingTaken();
  return read(text, ...more).products.map((old) => {
    const moved = moveProduct(old, choices, taken) as Moving;
    // Whatever comes out must be what the API takes.
    const checked = createProductSchema.safeParse({ body: moved.payload });
    expect(checked.success ? "" : JSON.stringify(checked.error.issues)).toBe("");
    return { old, ...moved };
  });
};
const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
const csv = (heading: string[], rows: Array<Record<string, string | number>>) => [heading, ...rows.map((row) => heading.map((name) => row[name] ?? ""))].map((row) => row.map(cell).join(",")).join("\n");

const oldNames = ["Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published", "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value", "Variant SKU", "Variant Grams", "Variant Inventory Tracker", "Variant Inventory Qty", "Variant Inventory Policy", "Variant Price", "Variant Compare At Price", "Variant Barcode", "Image Src", "Image Position", "Gift Card", "SEO Title", "SEO Description", "Fabric (product.metafields.custom.fabric)", "Variant Image", "Cost per item", "Status"];
const photo = (name: string) => `https://cdn.example.com/s/files/1/2/${name}.jpg?v=1`;
const kurta = [
  { Handle: "lawn-kurta", Title: "Lawn Kurta", "Body (HTML)": "<p>Soft &amp; light.</p><ul><li>Two pockets</li><li><p>Side slits</p></li></ul>", Vendor: "Noor", "Product Category": "Apparel & Accessories > Clothing", Type: "Kurtas", Tags: "summer, lawn", Published: "true", "Option1 Name": "Size", "Option1 Value": "S", "Option2 Name": "Color", "Option2 Value": "Red", "Variant SKU": "K-S-R", "Variant Grams": "250.0", "Variant Inventory Tracker": "x", "Variant Inventory Qty": 4, "Variant Inventory Policy": "deny", "Variant Price": "3200.00", "Variant Compare At Price": "4000.00", "Image Src": photo("front"), "Image Position": 1, "Gift Card": "false", "SEO Title": "Lawn kurta for summer", "Fabric (product.metafields.custom.fabric)": "Cotton", "Variant Image": photo("red"), "Cost per item": "1500", Status: "active" },
  { Handle: "lawn-kurta", "Option1 Value": "S", "Option2 Value": "Blue", "Variant SKU": "K-S-B", "Variant Inventory Tracker": "x", "Variant Inventory Qty": -2, "Variant Inventory Policy": "deny", "Variant Price": "3200.00", "Variant Compare At Price": "4000.00", "Image Src": photo("back"), "Image Position": 3, "Variant Image": photo("blue") },
  { Handle: "lawn-kurta", "Option1 Value": "M", "Option2 Value": "Red", "Variant SKU": "K-M-R", "Variant Inventory Tracker": "x", "Variant Inventory Qty": 7, "Variant Inventory Policy": "deny", "Variant Price": "3500.00", "Image Src": photo("side"), "Image Position": 2 },
  { Handle: "lawn-kurta", "Image Src": photo("detail"), "Image Position": 4 }
];
const cup = { Handle: "tea-cup", Title: "Tea cup", Vendor: "Clay & Co", Published: "true", "Option1 Name": "Title", "Option1 Value": "Default Title", "Variant Price": "900", Status: "draft" };

describe("the file with a row for each size", () => {
  const [first, second] = move(csv(oldNames, [...kurta, cup]));

  it("brings the name, the words, the address and the details", () => {
    expect(first.payload).toMatchObject({ name: "Lawn Kurta", slug: "lawn-kurta", description: "Soft & light.\n\n• Two pockets\n• Side slits", tags: ["summer", "lawn"], metaTitle: "Lawn kurta for summer", isActive: true });
    expect(first.old.category).toBe("Kurtas");
    expect(first.payload.attributes.map(({ label, value }) => [label, value])).toEqual([["Brand", "Noor"], ["Fabric", "Cotton"]]);
    expect(first.notes).toEqual([]);
  });

  it("brings each size and colour with its price, pieces, code and photo", () => {
    expect(first.payload).toMatchObject({ price: 4000, discountPrice: 3200, stock: 11, sizes: ["S", "M"], colors: ["Red", "Blue"] });
    expect(first.payload.variants.map(({ title, sku, price, discountPrice, stock, enabled, image }) => [title, sku, price, discountPrice, stock, enabled, image])).toEqual([
      ["S / Red", "K-S-R", null, null, 4, true, photo("red")],
      ["S / Blue", "K-S-B", null, null, 0, true, photo("blue")],
      ["M / Red", "K-M-R", 3500, null, 7, true, ""],
      // The old shop never had it, so it cannot be bought here either.
      ["M / Blue", "LAWN-KURTA-M-BLUE", null, null, 0, false, ""]
    ]);
  });

  it("keeps the photos in their order, and those of the colours", () => {
    expect(first.payload.images).toEqual(["front", "side", "back", "detail", "red", "blue"].map(photo));
    expect(photosOf(first.payload)).toHaveLength(6);
  });

  it("knows a product without sizes, and one that is not shown", () => {
    expect(second.payload).toMatchObject({ name: "Tea cup", options: [], variants: [], price: 900, discountPrice: null, isActive: false, sku: "TEA-CUP" });
    // Nobody counted it there, so the owner's own number is used.
    expect(second.old.variants[0].stock).toBeNull();
    expect(second.payload.stock).toBe(5);
  });

  it("says what has no place here", () => {
    expect(read(csv(oldNames, [...kurta, cup])).leftOut).toEqual(["Grams"]);
    expect(read(csv(oldNames, kurta)).leftOut).toEqual(["Vendor (the same everywhere)", "Grams"]);
  });

  it("brings what the owner pays: one number, or one for each size that differs", () => {
    const rows = kurta.slice(0, 3).map(({ "Cost per item": _known, ...row }: Record<string, string | number>) => row);
    const costs = (...numbers: string[]) => move(csv(oldNames, rows.map((row, index) => ({ ...row, "Cost per item": numbers[index] ?? "" }))))[0].costs;
    expect(costs()).toEqual([]);
    expect(costs("1500.00", "1500.00", "1500.00")).toEqual([{ variantId: "", cost: 1500 }]);
    const [small, blue, medium] = first.payload.variants.map(({ id }) => id);
    expect(costs("1500", "1500", "1800")).toEqual([{ variantId: small, cost: 1500 }, { variantId: blue, cost: 1500 }, { variantId: medium, cost: 1800 }]);
    // The cost is no part of the product, which everybody can read.
    expect(JSON.stringify(move(csv(oldNames, rows.map((row) => ({ ...row, "Cost per item": "1234.5" }))))[0].payload)).not.toContain("1234.5");
  });

  it("reads the new names of the same columns", () => {
    const names = ["Title", "URL handle", "Description", "Vendor", "Type", "Published on online store", "Status", "SKU", "Option1 name", "Option1 value", "Option1 Linked To", "Price", "Compare-at price", "Inventory tracker", "Inventory quantity", "Continue selling when out of stock", "Product image URL", "Image position", "Variant image URL", "Color (product.metafields.shopify.color-pattern)", "Neckline (product.metafields.shopify.neckline)"];
    const [shirt] = move(csv(names, [
      { Title: "Shirt", "URL handle": "shirt", Type: "Shirts", "Published on online store": "TRUE", Status: "Active", SKU: "A1", "Option1 name": "Color", "Option1 value": "navy-blue", "Option1 Linked To": "product.metafields.shopify.color-pattern", Price: "19.99", "Compare-at price": "24.99", "Inventory tracker": "x", "Inventory quantity": 47, "Continue selling when out of stock": "DENY", "Product image URL": photo("a"), "Image position": 1, "Color (product.metafields.shopify.color-pattern)": "navy-blue; off-white-1", "Neckline (product.metafields.shopify.neckline)": "v-neck" },
      { "URL handle": "shirt", SKU: "A2", "Option1 value": "off-white-1", Price: "19.99", "Compare-at price": "24.99", "Inventory tracker": "x", "Inventory quantity": 0, "Continue selling when out of stock": "CONTINUE" }
    ]));
    expect(shirt.payload).toMatchObject({ price: 24.99, discountPrice: 19.99, colors: ["Navy blue", "Off white"], attributes: [{ label: "Neckline", value: "V neck" }] });
    // "Go on selling" with none left: the file does not know a real number.
    expect(shirt.payload.variants.map(({ stock }) => stock)).toEqual([47, 5]);
  });

  it("adds up the pieces of several places from the stock file", () => {
    const withoutStock = csv(oldNames.filter((name) => name !== "Variant Inventory Qty"), kurta);
    expect(read(withoutStock).products[0].variants.map(({ stock }) => stock)).toEqual([null, null, null]);
    const names = ["Handle", "Title", "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value", "SKU", "Location", "Available (not editable)", "On hand (current)", "On hand (new)"];
    const line = (size: string, colour: string, place: string, available: string | number) => ({ Handle: "lawn-kurta", Title: "Lawn Kurta", "Option1 Name": "Size", "Option1 Value": size, "Option2 Name": "Color", "Option2 Value": colour, Location: place, "Available (not editable)": available, "On hand (current)": 99 });
    const stock = csv(names, [line("S", "Red", "Lahore", 3), line("S", "Red", "Karachi", 2), line("M", "Red", "Lahore", "not stocked"), line("S", "Blue", "Karachi", 1)]);
    expect(read(withoutStock, stock).products[0].variants.map(({ stock: pieces }) => pieces)).toEqual([5, 1, null]);
    expect(read(stock).fileProblem).toContain("only the stock");
  });

  it("puts a product together that is cut in two by the end of a file", () => {
    const { products } = read(csv(oldNames, kurta.slice(0, 2)), csv(oldNames, kurta.slice(2)));
    expect(products).toHaveLength(1);
    expect(products[0].variants).toHaveLength(3);
  });

  it("leaves gift cards behind, and says so", () => {
    expect(read(csv(oldNames, [{ ...cup, "Gift Card": "true" }])).products[0].problem).toContain("gift card");
  });
});

const parentNames = ["ID", "Type", "SKU", "Name", "Published", "Is featured?", "Visibility in catalog", "Short description", "Description", "Date sale price starts", "Date sale price ends", "In stock?", "Stock", "Backorders allowed?", "Weight (kg)", "Length (cm)", "Sale price", "Regular price", "Categories", "Tags", "Images", "Parent", "Upsells", "External URL", "Attribute 1 name", "Attribute 1 value(s)", "Attribute 1 visible", "Attribute 1 global", "Attribute 2 name", "Attribute 2 value(s)", "Attribute 2 visible", "Attribute 2 global", "Attribute 3 name", "Attribute 3 value(s)", "Attribute 3 visible", "Meta: _seo", "Meta: badge"];
const hoodie = { ID: 10, Type: "variable", SKU: "HOOD", Name: "Men's Hoodie & Cap", Published: 1, "Visibility in catalog": "visible", "Short description": "Warm.", Description: "First line\\n\\n<strong>Second</strong> line [gallery ids=\"1,2\"]", "In stock?": 1, Categories: "Clothing, Clothing > Hoodies, Sale", Tags: "winter, new\\, warm", Images: `${photo("h1")}, ${photo("h2")}`, "Attribute 1 name": "Color", "Attribute 1 value(s)": "Black, Off white", "Attribute 1 visible": 1, "Attribute 2 name": "Size", "Attribute 2 value(s)": "M, L", "Attribute 2 visible": 1, "Attribute 3 name": "Fabric", "Attribute 3 value(s)": "Cotton, Wool", "Attribute 3 visible": 1 };
const child = (id: number, colour: string, size: string, more: Record<string, string | number> = {}) => ({ ID: id, Type: "variation", Name: "Hoodie - x", Published: 1, "In stock?": 1, "Regular price": "2500", Parent: "HOOD", "Attribute 1 name": "Color", "Attribute 1 value(s)": colour, "Attribute 2 name": "Size", "Attribute 2 value(s)": size, ...more });

describe("the file with a row for each product and its sizes below", () => {
  it("brings a product with its sizes", () => {
    const [first] = move(csv(parentNames, [hoodie, child(11, "Black", "M", { SKU: "H-B-M", Stock: 3, Images: photo("black") }), child(12, "Black", "L", { Stock: 2, "Sale price": "2000" }), child(13, "Off white", "", { Stock: 6, "Regular price": "2700" })]));
    expect(first.old).toMatchObject({ slug: "mens-hoodie-cap", category: "Hoodies" });
    expect(first.payload).toMatchObject({ name: "Men's Hoodie & Cap", slug: "mens-hoodie-cap", sku: "HOOD", description: "First line\n\nSecond line", shortDescription: "Warm.", tags: ["winter", "new, warm", "Sale"], price: 2500, discountPrice: 2000, colors: ["Black", "Off white"], sizes: ["M", "L"] });
    expect(first.payload.attributes).toMatchObject([{ label: "Fabric", value: "Cotton, Wool" }]);
    expect(first.payload.images).toEqual([photo("h1"), photo("h2"), photo("black")]);
    expect(first.payload.variants.map(({ title, price, discountPrice, stock }) => [title, price, discountPrice, stock])).toEqual([["Black / M", 2500, null, 3], ["Black / L", null, null, 2], ["Off white / M", 2700, null, 6], ["Off white / L", 2700, null, 6]]);
    expect(first.notes).toEqual(["It was also in: Sale. A product has one category here, so these are tags now."]);
  });

  it("keeps pieces together that were counted together", () => {
    const sizes = ["Black", "Off white"].flatMap((colour, a) => ["M", "L"].map((size, b) => child(20 + a * 2 + b, colour, size)));
    const [first] = move(csv(parentNames, [{ ...hoodie, Stock: 9 }, ...sizes]));
    expect(first.payload).toMatchObject({ stock: 9, variants: [], price: 2500, sizes: ["M", "L"], colors: ["Black", "Off white"] });
    // Different prices need rows of their own, so the pieces are shared out. Not one is lost.
    const [second] = move(csv(parentNames, [{ ...hoodie, Stock: 9 }, ...sizes.map((size, index) => (index ? size : { ...size, "Regular price": "3000" }))]));
    expect(second.payload.variants.map(({ stock }) => stock)).toEqual([3, 2, 2, 2]);
    expect(second.payload.stock).toBe(9);
    expect(second.notes.join()).toContain("9 pieces were counted for all sizes together");
  });

  it("understands sales with days, and prices with a comma", () => {
    const simple = { ID: 1, Type: "simple", Name: "Mug", Published: 1, "In stock?": 0, "Regular price": "19,99", "Sale price": "15,00" };
    const one = (more: Record<string, string | number>) => move(csv(parentNames, [{ ...simple, ...more }]))[0];
    expect(one({}).payload).toMatchObject({ price: 19.99, discountPrice: 15, stock: 0 });
    expect(one({ "Date sale price ends": "2026-11-01" }).payload.discountPrice).toBeNull();
    const later = one({ "Date sale price starts": "2027-03-01" });
    expect([later.payload.discountPrice, later.notes.join()]).toEqual([null, "It has a sale price that starts later. Please make that sale here."]);
    expect(one({ "Date sale price ends": "2027-01-15" }).notes.join()).toContain("2027-01-15");
    expect(one({ "Regular price": "1,500", "Sale price": "" }).payload.price).toBe(1500);
  });

  it("says why some things stay behind", () => {
    const { products, leftOut } = read(csv(parentNames, [
      { ID: 1, Type: "grouped", Name: "Set" }, { ID: 2, Type: "external", Name: "Book", "External URL": "https://books.example.com/1" }, { ID: 3, Type: "simple, downloadable, virtual", Name: "Pattern" },
      { ...child(4, "Black", "M"), Parent: "id:99" }, { ID: 5, Type: "simple", Name: "Vase", Published: 1, "Weight (kg)": "1.2", "Length (cm)": 10, Upsells: "id:1", "Meta: _seo": "x", "Meta: badge": "hot" }
    ]));
    expect(products.map(({ problem }) => problem)).toEqual([expect.stringContaining("group of other products"), expect.stringContaining("https://books.example.com/1"), expect.stringContaining("file to download"), "", expect.stringContaining("not in the file")]);
    expect(leftOut).toEqual(["Weight (kg)", "Size of the parcel", "Upsells", "Extra fields of plugins"]);
  });

  it("hides a product without a price instead of giving it away", () => {
    const [vase] = move(csv(parentNames, [{ ID: 5, Type: "simple", Name: "Vase", Published: 1 }]));
    expect(vase.payload).toMatchObject({ price: 0, isActive: false });
    expect(vase.notes.join()).toContain("no price");
  });
});

describe("moving in", () => {
  const products = [{ _id: "1", name: "lawn kurta", slug: "lawn-kurta", sku: "OTHER", variants: [] }, { _id: "2", name: "Something", slug: "tea-cup", sku: "S-1", variants: [{ sku: "k-m-r" }] }, { _id: "3", name: "Tea cup", slug: "sample", sku: "SAMPLE", isSample: true }] as unknown as Product[];

  it("knows what is here already, so a stopped move can go on", () => {
    const { products: old } = read(csv(oldNames, [...kurta, ...kurta.slice(0, 1).map((row) => ({ ...row, Handle: "lawn-kurta-2", "Variant SKU": "NEW" })), cup]));
    // One of that name is here, and the file has two. A sample does not count.
    expect(old.map(findHere([products[0], products[2]]))).toEqual([true, false, false]);
    expect(findHere([products[1]])(old[0])).toBe(true);
  });

  it("gives no address and no code twice", () => {
    const taken = takenIn(products);
    const [old] = read(csv(oldNames, [{ ...cup, "Variant SKU": "s-1" }])).products;
    const moved = moveProduct(old, choices, taken) as Moving;
    expect(moved.payload).toMatchObject({ slug: "tea-cup-2", sku: "s-1-2" });
    expect(moved.notes.join(" ")).toContain("/products/tea-cup-2");
    expect((moveProduct(old, choices, taken) as Moving).payload).toMatchObject({ slug: "tea-cup-3", sku: "s-1-3" });
  });

  it("uses only photos that were copied", () => {
    const [{ payload }] = move(csv(oldNames, kurta));
    const moved = withPhotos(payload, new Map([[photo("front"), "https://here.example.com/1.jpg"], [photo("red"), "https://here.example.com/2.jpg"]]));
    expect(moved.images).toEqual(["https://here.example.com/1.jpg", "https://here.example.com/2.jpg"]);
    expect(moved.variants.map(({ image }) => image)).toEqual(["https://here.example.com/2.jpg", "", "", ""]);
    expect(photoToFetch(photo("front"))).toBe("https://cdn.example.com/s/files/1/2/front.jpg?v=1&width=2400");
    expect(photoToFetch("https://shop.example.com/wp/a.jpg")).toBe("https://shop.example.com/wp/a.jpg");
  });

  it("refuses more choices than a product can hold", () => {
    const rows = Array.from({ length: 61 }, (_, index) => ({ Handle: "x", ...(index ? {} : { Title: "Wool", "Option1 Name": "Shade" }), "Option1 Value": `No ${index}`, "Variant Price": 10 }));
    expect(moveProduct(read(csv(oldNames, rows)).products[0], choices, nothingTaken())).toEqual({ problem: expect.stringContaining("61 choices") });
  });

  it("finds the categories, and makes the others", () => {
    const own = [{ _id: "k", name: "kurtas", slug: "kurtas" }] as Category[];
    expect(categoriesOf(read(csv(oldNames, [...kurta, cup])).products, own)).toEqual([{ name: "Kurtas", count: 1, id: "k" }, { name: "", count: 1, id: "" }]);
    // The "Other" of an earlier try is used again.
    expect(categoriesOf(read(csv(oldNames, [cup])).products, [{ _id: "o", name: "Other", slug: "other" }] as Category[])).toEqual([{ name: "", count: 1, id: "o" }]);
    expect(newCategory("Kurtas!", own)).toEqual({ name: "Kurtas!", slug: "kurtas-2" });
    expect(newCategory("کرتے", own)).toEqual({ name: "کرتے", slug: "category" });
  });

  it("tells the files apart", () => {
    expect(isOldShopFile(csv(oldNames, kurta))).toBe(true);
    expect(isOldShopFile(csv(parentNames, [hoodie]))).toBe(true);
    expect(isOldShopFile(exampleCsv("Women"))).toBe(false);
    expect(read(exampleCsv("Women")).fileProblem).toContain("file-1.csv");
    expect(read("").fileProblem).toContain("not a product file");
    expect(read(csv(oldNames, [])).fileProblem).toContain("no products");
  });
});

describe("bringing the products in", () => {
  type Asked = { path: string; body: Record<string, unknown> };
  /** The shop's API, with an answer or a problem for each question. */
  const bring = async (answer: (asked: Asked, count: number) => unknown, options: Partial<Parameters<typeof runMove>[0]> = {}) => {
    const { products } = read(csv(oldNames, [...kurta, cup, { ...cup, Handle: "milk-jug", Title: "Milk jug", "Image Src": photo("front") }]));
    const asked: Asked[] = [];
    const done: Array<[string, Outcome]> = [];
    const pauses: number[] = [];
    let photos = 0;
    const send = (async (path, { body }) => {
      const question = { path, body: JSON.parse(body) as Record<string, unknown> };
      asked.push(question);
      const data = answer(question, asked.filter((each) => each.path === path).length);
      if (data instanceof Error) throw data;
      return { data };
    }) as Send;
    const problem = await runMove({
      products, here: { products: [], categories: [] }, categories: categoriesOf(products, []).map((category) => ({ ...category, choice: category.id })), pieces: 3, isHidden: false,
      send, pause: async (ms) => void pauses.push(ms), isStopped: () => false, onDone: (product, outcome) => done.push([product.name, outcome]), onPhoto: () => { photos += 1; }, ...options
    }).then(() => null, (cause: unknown) => cause);
    return { asked, done, pauses, photos, problem, sent: (path: string) => asked.filter((each) => each.path === path).map(({ body }) => body) };
  };
  const goodAnswer = ({ path, body }: Asked) => (path === "/api/categories" ? { category: { _id: String(body.name).length.toString(16).padStart(24, "0"), name: body.name, slug: body.slug } } : path === "/api/uploads/copy" ? { url: String(body.url).replace("cdn.example.com", "here.example.com") } : { product: {} });

  it("makes the categories, copies each photo once and saves products that only use the copies", async () => {
    const { sent, done, photos, problem } = await bring(goodAnswer);
    expect(problem).toBeNull();
    expect(sent("/api/categories").map(({ name }) => name)).toEqual(["Other", "Kurtas"]);
    expect(sent("/api/uploads/copy")).toHaveLength(6);
    expect(photos).toBe(6);
    expect(done.map(([name, { state }]) => [name, state]).sort()).toEqual([["Lawn Kurta", "saved"], ["Milk jug", "saved"], ["Tea cup", "saved"]]);
    const products = sent("/api/products");
    expect(JSON.stringify(products)).not.toContain("cdn.example.com");
    for (const body of products) expect(createProductSchema.safeParse({ body }).success).toBe(true);
    expect(new Set(products.map(({ category }) => category)).size).toBe(2);
  });

  it("keeps the product when only its cost is lost, and says so", async () => {
    const withIds = (asked: Asked) => (asked.path === "/api/products" ? { product: { _id: "f".repeat(24) } } : goodAnswer(asked));
    const good = await bring(withIds);
    const costs = good.sent("/api/earnings/costs");
    expect(costs).toHaveLength(1);
    expect(saveCostsSchema.safeParse({ body: costs[0] }).success).toBe(true);
    expect(good.done.flatMap(([, { notes }]) => notes).join()).not.toContain("costs you");
    const bad = await bring((asked) => (asked.path === "/api/earnings/costs" ? new ApiClientError("no", 400) : withIds(asked)));
    expect(bad.done.find(([name]) => name === "Lawn Kurta")?.[1]).toMatchObject({ state: "saved", notes: [expect.stringContaining("What it costs you did not come along")] });
  });

  it("goes on without a photo that is gone, and names it", async () => {
    const { done, sent } = await bring((asked) => (asked.path === "/api/uploads/copy" && String(asked.body.url).includes("side") ? new ApiClientError("gone", 422) : goodAnswer(asked)));
    expect(done.find(([name]) => name === "Lawn Kurta")?.[1]).toEqual({ state: "saved", notes: [`One photo could not be copied: ${photo("side")}`] });
    expect((sent("/api/products").find(({ name }) => name === "Lawn Kurta")?.images as string[]).length).toBe(5);
  });

  it("waits when it is too much at once", async () => {
    const { pauses, problem, done } = await bring((asked, count) => (asked.path === "/api/uploads/copy" && count === 1 ? new ApiClientError("too many", 429) : goodAnswer(asked)));
    expect([pauses, problem, done.length]).toEqual([[60_000], null, 3]);
  });

  it("does not save a product twice when only the answer got lost", async () => {
    let tried = 0;
    const { done, problem } = await bring((asked) => {
      if (asked.path !== "/api/products" || asked.body.name !== "Tea cup") return goodAnswer(asked);
      tried += 1;
      return new ApiClientError("x", tried === 1 ? 0 : 409);
    });
    expect([tried, problem]).toEqual([2, null]);
    expect(done.find(([name]) => name === "Tea cup")?.[1].state).toBe("saved");
  });

  it("stops at once when nothing more can work", async () => {
    const full = await bring((asked) => (asked.path === "/api/products" ? new ApiClientError("Your plan allows up to 25 products", 403) : goodAnswer(asked)), {});
    expect(full.problem).toBeInstanceOf(MoveStopped);
    expect(String(full.problem)).toContain("25 products");
    expect(full.done).toEqual([]);
    const down = await bring((asked) => (asked.path === "/api/uploads/copy" ? new ApiClientError("The photo service is not set up", 503) : goodAnswer(asked)));
    expect(down.problem).toBeInstanceOf(MoveStopped);
    // The product with photos stays out. It is not saved without them.
    expect(down.sent("/api/products").map(({ name }) => name)).not.toContain("Lawn Kurta");
  });

  it("goes on with the others when the shop refuses one", async () => {
    const { done, problem } = await bring((asked) => (asked.body.name === "Tea cup" ? new ApiClientError("Product name is odd", 400) : goodAnswer(asked)));
    expect(problem).toBeNull();
    expect(done.find(([name]) => name === "Tea cup")?.[1]).toEqual({ state: "failed", notes: ["Product name is odd"] });
    expect(done.filter(([, { state }]) => state === "saved")).toHaveLength(2);
  });
});

describe("text out of a web page", () => {
  it("keeps parts, points and tables readable", () => {
    expect(htmlToText("<style>p{}</style><h2>Size</h2><table><tr><th>Size</th><th>Chest</th></tr><tr><td>S</td><td>36&quot;</td></tr></table><p>Wash&nbsp;cold<br>Dry flat</p>").text).toBe('Size\n\nSize | Chest\nS | 36"\n\nWash cold\nDry flat');
    expect(htmlToText("a &lt;b&gt; &#8211; &#x27;c&#x27; &unknown; 5 < 6").text).toBe("a <b> – 'c' &unknown; 5 < 6");
    expect(htmlToText('<p>x</p><img alt="a" src="//cdn.example.com/a.jpg"><iframe src="https://v.example.com"></iframe>')).toEqual({ text: "x", photos: ["//cdn.example.com/a.jpg"], hasVideo: true });
    expect(htmlToText("One\n\nTwo\nThree", true).text).toBe("One\n\nTwo\nThree");
  });

  it("does not cut a word in two", () => {
    expect(cutText("one two three four", 15)).toBe("one two three");
    expect(cutText("short", 15)).toBe("short");
  });
});
