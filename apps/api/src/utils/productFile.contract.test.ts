import { describe, expect, it } from "vitest";
import { storeType } from "../../../../packages/shared/src/storeTypes";
import { decodeFile, exampleCsv, parseCsv, productsToCsv, readProductFile } from "../../../admin/app/products/spreadsheet/productFile";
import type { Category, Product } from "../../../admin/app/products/types";
import { createProductSchema, updateProductSchema } from "../validators/product.validation.js";

const categoryId = "a".repeat(24);
const categories = [{ _id: categoryId, name: "Women", slug: "women" }, { _id: "b".repeat(24), name: "Shoes", slug: "shoes" }] as Category[];
const product = {
  _id: "c".repeat(24), sku: "K-1", name: 'Kurta, "long"', slug: "kurta", category: { _id: categoryId, name: "Women", slug: "women" }, price: 4590, discountPrice: 3990, stock: 7,
  isActive: true, shortDescription: "=1+1", description: "Line one\nLine two", sizes: ["S", "M"], colors: ["Black"], tags: ["lawn"], images: ["https://res.example.com/w_300,h_400/a.jpg", "https://res.example.com/b.jpg"], variants: []
} as unknown as Product;
const read = (text: string, products = [product]) => readProductFile(text, products, categories);
const one = (text: string, products = [product]) => read(text, products).rows[0];

describe("the products file", () => {
  it("changes nothing when a downloaded file comes back untouched", () => {
    const file = productsToCsv([product], categories);
    expect(file).toContain("'=1+1");
    expect(one(file)).toMatchObject({ action: "same", problems: [], notes: [], stockChange: null });
    expect(one(file.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, ";"))).toMatchObject({ action: "same" });
  });

  it("keeps the zeros of an SKU, which Excel would drop", () => {
    const zeros = { ...product, sku: "00123" };
    const file = productsToCsv([zeros], categories);
    expect(file).toContain("'00123,");
    expect(one(file, [zeros])).toMatchObject({ action: "same", problems: [] });
  });

  it("makes new products that the API accepts", () => {
    const { rows } = read(exampleCsv("women"), []);
    expect(rows[0]).toMatchObject({ action: "create", changes: { slug: "embroidered-lawn-suit", category: categoryId, price: 4590, discountPrice: 3990, stock: 12, sizes: ["XS", "S", "M"], isActive: true } });
    expect(createProductSchema.safeParse({ body: rows[0].changes }).success).toBe(true);
    expect(rows[0].changes.images).toHaveLength(2);

    const candle = storeType("home");
    const [row] = read(exampleCsv("women", candle), []).rows;
    expect(row).toMatchObject({ action: "create", problems: [], changes: { name: candle.productExample } });
    expect(createProductSchema.safeParse({ body: row.changes }).success).toBe(true);
  });

  it("changes only what differs, and says so", () => {
    const row = one("sku,Price,Sale price,Description\nk-1,\"Rs 5,000\",,");
    expect(row).toMatchObject({ action: "update", productId: product._id, changes: { price: 5000, discountPrice: null } });
    expect(Object.keys(row.changes)).toHaveLength(2);
    expect(row.notes).toEqual(["Price: 4590 → 5000", "Sale price 3990 removed"]);
    expect(updateProductSchema.safeParse({ params: { id: row.productId }, body: row.changes }).success).toBe(true);
    // No "Sale price" column at all leaves the sale alone.
    expect(one("SKU,Price\nK-1,5000").changes).toEqual({ price: 5000 });
  });

  it("keeps a different stock number apart, because the shop may have sold some since", () => {
    expect(one("SKU,Stock\nK-1,9")).toMatchObject({ action: "same", changes: {}, stockChange: { from: 7, to: 9 } });
    const withSizes = { ...product, variants: [{}] } as Product;
    expect(one("SKU,Stock,Sizes\nK-1,9,XL", [withSizes])).toMatchObject({ action: "same", changes: {}, stockChange: null });
  });

  it("keeps what a piece costs apart, because everybody can read a product", () => {
    const costs = new Map([[product._id, 2000]]);
    const file = productsToCsv([product], categories, costs);
    expect(readProductFile(file, [product], categories, costs).rows[0]).toMatchObject({ action: "same", costChange: null });
    const [row] = readProductFile("SKU,Cost\nK-1,\"2,150\"", [product], categories, costs).rows;
    expect(row).toMatchObject({ action: "update", changes: {}, costChange: 2150, notes: ["It costs you: 2000 → 2150"] });
    // An empty cell changes nothing, and neither does a file from before this column.
    expect(readProductFile("SKU,Cost\nK-1,", [product], categories, costs).rows[0]).toMatchObject({ action: "same", costChange: null });
    expect(one("SKU,Cost\nK-1,cheap").problems.join()).toContain("not a number");
    expect(read(exampleCsv("women"), []).rows[0].costChange).toBe(2100);
  });

  it("explains what is wrong in a row and never sends it", () => {
    const problems = (line: string) => one(`SKU,Name,Category,Price,Sale price,Stock,Visible,Image links\n${line}`).problems.join(" ");
    expect(problems(",Shirt,Women,10,,1,yes,")).toMatch("SKU is missing");
    expect(problems("N-1,Shirt,Hats,10,,1,yes,")).toMatch('no category called "Hats"');
    expect(problems('N-1,Shirt,Women,"12,5",,1,yes,')).toMatch('Price "12,5"');
    expect(problems("N-1,Shirt,Women,-10,,1,yes,")).toMatch('Price "-10"');
    expect(problems("N-1,Shirt,Women,10,20,1,yes,")).toMatch("higher than the price");
    expect(problems("K-1,,,100,3990,,,")).toMatch("higher than the price");
    expect(problems("N-1,Shirt,Women,10,,1.5,yes,")).toMatch("whole number");
    expect(problems("N-1,Shirt,Women,10,,1,maybe,")).toMatch('"yes" or "no"');
    expect(problems("N-1,Shirt,Women,10,,1,yes,photo.jpg")).toMatch("photo link");
    expect(problems("1.23E+12,Shirt,Women,10,,1,yes,")).toMatch("Excel shortened");
    expect(problems("N-1,,,,,,,")).toMatch(/Name is missing.*Category is missing.*Price is missing/);
    expect(read("SKU,Name,Category,Price\nN-1,A one,Women,1\nn-1,B two,Women,1").rows[1].problems[0]).toMatch("already used in row 2");
  });

  it("gives every new product its own web address", () => {
    const { rows } = read("SKU,Name,Category,Price\nN-1,Kurta,Women,1\nN-2,Kurta,Women,1\nN-3,لان سوٹ,Women,1");
    expect(rows.map((row) => row.changes.slug)).toEqual(["kurta-2", "kurta-3", "n-3"]);
  });

  it("understands files from Excel", () => {
    expect(parseCsv('\uFEFFSKU;Name\r\nA;"x ""y"";\nz"\r\n\r\nB;w')).toEqual([{ line: 1, cells: ["SKU", "Name"] }, { line: 2, cells: ["A", 'x "y";\nz'] }, { line: 4, cells: ["B", "w"] }]);
    expect(decodeFile(new Uint8Array([0x43, 0x61, 0x66, 0xe9]).buffer)).toBe("Café");
    expect(decodeFile(new TextEncoder().encode("Café").buffer as ArrayBuffer)).toBe("Café");
    expect(read("PK\u0003\u0004 binary").fileProblem).toMatch("save it as CSV");
    expect(read("").fileProblem).toMatch("empty");
  });
});
