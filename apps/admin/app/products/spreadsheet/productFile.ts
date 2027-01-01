import { hasLargePrices, say, shopCountry, storeType, type StoreType } from "@shoppilot/shared";
import { keepDigits, toCsv } from "../../lib/csv";
import type { Category, Product } from "../types";

// Reads and writes the products file (CSV) that owners edit in Excel or Google Sheets.

const columns = ["SKU", "Name", "Category", "Price", "Sale price", "Cost", "Stock", "Visible", "Short description", "Description", "Sizes", "Colours", "Tags", "Image links"] as const;
type Column = (typeof columns)[number];

// Other names people, and other shop systems, give the same columns.
const otherNames: Record<string, Column> = {
  "product name": "Name", title: "Name", "regular price": "Price", "discount price": "Sale price", "cost per item": "Cost", "cost price": "Cost", "cost of goods": "Cost", quantity: "Stock", qty: "Stock",
  published: "Visible", active: "Visible", size: "Sizes", colour: "Colours", color: "Colours", colors: "Colours", images: "Image links", image: "Image links", "image link": "Image links"
};

export type ProductChanges = Partial<Pick<Product, "name" | "slug" | "price" | "discountPrice" | "stock" | "isActive" | "shortDescription" | "description" | "sizes" | "colors" | "tags" | "images" | "sku">> & { category?: string };

export type FileRow = {
  /** The row number in the spreadsheet. */
  line: number;
  name: string;
  sku: string;
  action: "create" | "update" | "same" | "problem";
  /** The product to change; empty for a new one. */
  productId: string;
  changes: ProductChanges;
  /** What will change, in words. */
  notes: string[];
  problems: string[];
  /** The stock in the file, when it differs from the shop's. */
  stockChange: null | { from: number; to: number };
  /** What the owner pays for one piece. It is saved apart from the product, because shoppers never see it. */
  costChange: null | number;
};

/** Excel separates cells with ";" in some countries, and pasted sheets use tabs. */
const findSeparator = (text: string) => {
  const heading = text.split(/\r?\n/, 1)[0] ?? "";
  return [",", ";", "\t"].reduce((best, mark) => (heading.split(mark).length > heading.split(best).length ? mark : best));
};

export const parseCsv = (source: string) => {
  const text = source.replace(/^\uFEFF/, "");
  const separator = findSeparator(text);
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let row = 1;

  const endRow = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim())) rows.push({ line: row, cells });
    cells = [];
    cell = "";
    row += 1;
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character !== '"') cell += character;
      else if (text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = false;
    } else if (character === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (character === separator) {
      cells.push(cell);
      cell = "";
    } else if (character === "\n") endRow();
    else if (character !== "\r") cell += character;
  }
  if (cell || cells.length) endRow();
  return rows;
};

/** Excel saves a plain CSV in the computer's old encoding, which would break letters such as "é". */
export const decodeFile = (bytes: ArrayBuffer) => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
};

const categoryIdOf = (product: Product) => (typeof product.category === "string" ? product.category : product.category?._id ?? "");

/** What one piece costs the owner, by the id of the product. */
export type Costs = Map<string, number>;

export const productsToCsv = (products: Product[], categories: Category[], costs: Costs = new Map()) =>
  toCsv([
    columns.map((column) => say(column)),
    ...products.map((product) => [
      keepDigits(product.sku),
      product.name,
      categories.find((category) => category._id === categoryIdOf(product))?.name ?? "",
      product.price,
      product.discountPrice ?? "",
      costs.get(product._id) ?? "",
      product.stock,
      product.isActive ? "yes" : "no",
      product.shortDescription ?? "",
      product.description ?? "",
      (product.sizes ?? []).join(", "),
      (product.colors ?? []).join(", "),
      (product.tags ?? []).join(", "),
      (product.images ?? []).join(" ")
    ])
  ]);

export const exampleCsv = (categoryName: string, { productExample, size, color }: Pick<StoreType, "productExample" | "size" | "color"> = storeType()) =>
  toCsv([
    columns.map((column) => say(column)),
    ["ITEM-001", productExample, categoryName, ...(hasLargePrices(shopCountry()) ? [4590, 3990, 2100] : [45, 39, 21]), 12, "yes", "One short sentence about it", "Everything a shopper wants to know, in two or three sentences.", size?.suggestions.slice(0, 3).join(", ") ?? "", color?.suggestions.slice(0, 2).join(", ") ?? "", "summer, gift", "https://example.com/front.jpg https://example.com/back.jpg"]
  ]);

/** "Rs 4,590" and "1,00,000" are fine. "12,5" is not: it could mean 12.5 or 125. */
const readNumber = (value: string) => {
  const text = value.replace(/^[^\d-]+/, "").replace(/[\s/-]+$/, "").trim();
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(text)) return Number(text.replace(/,/g, ""));
  return null;
};

const readList = (value: string) => [...new Set(value.split(/[,;|\n]/).map((item) => item.trim()).filter(Boolean))];
// Web addresses can hold commas themselves, so a comma only separates when another address follows.
const readLinks = (value: string) => [...new Set(value.split(/[\s|]+|[,;](?=\s*https?:)/).map((item) => item.replace(/[,;]$/, "")).filter(Boolean))];
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150).replace(/-+$/, "");
const sameText = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isLink = (value: string) => /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(value) && URL.canParse(value);

export const readProductFile = (text: string, products: Product[], categories: Category[], costs: Costs = new Map()): { rows: FileRow[]; fileProblem: string } => {
  const [heading, ...lines] = parseCsv(text);
  if (!heading) return { rows: [], fileProblem: "This file is empty." };

  const position = new Map<Column, number>();
  heading.cells.forEach((cell, index) => {
    const name = cell.trim().toLowerCase().replace(/[_-]+/g, " ");
    const column = columns.find((known) => known.toLowerCase() === name) ?? otherNames[name];
    if (column && !position.has(column)) position.set(column, index);
  });
  if (!position.has("SKU")) return { rows: [], fileProblem: "The first row must hold the column names, and one of them must be SKU. If this is an Excel file, save it as CSV first." };
  if (!lines.length) return { rows: [], fileProblem: "This file has column names but no products under them." };

  const bySku = new Map(products.map((product) => [product.sku.trim().toLowerCase(), product]));
  const usedSlugs = new Set(products.map((product) => product.slug));
  const seenSkus = new Map<string, number>();
  const freeSlug = (name: string, sku: string) => {
    const base = [slugify(name), slugify(sku)].find((slug) => slug.length >= 2) ?? "product";
    let slug = base;
    for (let number = 2; usedSlugs.has(slug); number += 1) slug = `${base}-${number}`;
    usedSlugs.add(slug);
    return slug;
  };

  const rows = lines.map(({ line, cells }): FileRow => {
    const read = (column: Column) => (cells[position.get(column) ?? -1] ?? "").trim().replace(/^'(?=[=+\-@\t]|0\d+$|\d{16,}$)/, "");
    const problems: string[] = [];
    const notes: string[] = [];
    const changes: ProductChanges = {};
    const sku = read("SKU");
    const known = bySku.get(sku.toLowerCase());
    const hasVariants = Boolean(known?.variants?.length);

    const number = (column: Column, whole = false) => {
      const value = read(column);
      if (!value) return null;
      const result = readNumber(value);
      if (result === null || (whole && !Number.isInteger(result))) {
        problems.push(`${column} "${value}" is not a ${whole ? "whole " : ""}number.`);
        return null;
      }
      return result;
    };
    /** Keeps a change only when it differs from what the shop already has. */
    const change = <TKey extends keyof ProductChanges>(key: TKey, value: ProductChanges[TKey], current: unknown, note: string) => {
      if (known && sameText(value, current)) return;
      changes[key] = value;
      if (known) notes.push(note);
    };
    const text = (column: Column, key: "name" | "shortDescription" | "description", limit: number) => {
      const value = read(column);
      if (!value) return;
      if (value.length > limit) problems.push(`${column} is too long (${value.length} letters, at most ${limit}).`);
      change(key, value, (known?.[key] ?? "").trim().replace(/\r\n/g, "\n"), key === "name" ? `Name: ${known?.name} → ${value}` : `${column} changed`);
    };
    const list = (column: "Sizes" | "Colours" | "Tags", key: "sizes" | "colors" | "tags") => {
      const value = readList(read(column));
      if (!value.length) return;
      if (value.some((item) => item.length > 80)) problems.push(`${say(column)}: write a comma between each one.`);
      if (hasVariants && column !== "Tags") {
        if (!sameText(value, known?.[key] ?? [])) notes.push(say`${say(column)} stay as they are: this product has its own list of sizes and colours`);
        return;
      }
      change(key, value, known?.[key] ?? [], `${say(column)}: ${value.join(", ")}`);
    };

    const earlierRow = seenSkus.get(sku.toLowerCase());
    if (!sku) problems.push("SKU is missing. Each product needs its own code.");
    else if (/^\d(\.\d+)?E\+\d+$/i.test(sku)) problems.push(`Excel shortened this SKU to ${sku}. Set the SKU column to "Text" and write it again.`);
    else if (sku.length < 2 || sku.length > 120) problems.push("SKU must have between 2 and 120 letters.");
    else if (earlierRow) problems.push(`SKU ${sku} is already used in row ${earlierRow}.`);
    else seenSkus.set(sku.toLowerCase(), line);

    text("Name", "name", 160);
    if (read("Name").length === 1) problems.push("Name must have at least 2 letters.");
    if (!known && !read("Name")) problems.push("Name is missing.");

    const categoryName = read("Category");
    const matching = categories.filter((item) => [item.name, item.slug].some((label) => label.trim().toLowerCase() === categoryName.toLowerCase()));
    if (categoryName && !matching.length) problems.push(`There is no category called "${categoryName}". Add it under Categories first.`);
    else if (matching[0]) {
      const current = known ? categoryIdOf(known) : "";
      // Two categories can share a name; the product's own one then counts as unchanged.
      if (!matching.some((item) => item._id === current)) change("category", matching[0]._id, current, `Category: ${matching[0].name}`);
    } else if (!known) problems.push("Category is missing.");

    const price = number("Price");
    if (price !== null) change("price", price, known?.price, `Price: ${known?.price} → ${price}`);
    else if (!known && !read("Price")) problems.push("Price is missing.");

    // An empty sale price in the file ends the sale: it is the only way to say so there.
    if (position.has("Sale price")) {
      const salePrice = number("Sale price");
      if (salePrice !== null || !read("Sale price")) change("discountPrice", salePrice, known?.discountPrice ?? null, salePrice === null ? `Sale price ${known?.discountPrice} removed` : `Sale price: ${known?.discountPrice ?? "none"} → ${salePrice}`);
    }
    const finalPrice = price ?? known?.price;
    const finalSalePrice = changes.discountPrice !== undefined ? changes.discountPrice : known?.discountPrice ?? null;
    if (finalPrice !== undefined && finalSalePrice !== null && finalSalePrice > finalPrice) problems.push(`Sale price ${finalSalePrice} is higher than the price ${finalPrice}.`);

    const cost = number("Cost");
    const oldCost = known ? costs.get(known._id) ?? null : null;
    const costChange = cost && cost !== oldCost ? cost : null;
    if (known && costChange) notes.push(`It costs you: ${oldCost ?? "not known"} → ${costChange}`);

    const visible = read("Visible").toLowerCase();
    if (/^(yes|y|true|1|active|visible)$/.test(visible)) change("isActive", true, known?.isActive, "Shown in the shop");
    else if (/^(no|n|false|0|inactive|hidden|draft)$/.test(visible)) change("isActive", false, known?.isActive, "Hidden from the shop");
    else if (visible) problems.push(`Visible must be "yes" or "no", not "${read("Visible")}".`);

    text("Short description", "shortDescription", 500);
    text("Description", "description", 5000);
    list("Sizes", "sizes");
    list("Colours", "colors");
    list("Tags", "tags");

    const images = readLinks(read("Image links"));
    const brokenLink = images.find((link) => !isLink(link));
    if (brokenLink) problems.push(`"${brokenLink.slice(0, 60)}" is not a photo link. It must start with https://`);
    else if (images.length) change("images", images, known?.images ?? [], `Photos: ${images.length}`);

    const stock = number("Stock", true);
    let stockChange: FileRow["stockChange"] = null;
    if (!known) changes.stock = stock ?? 0;
    else if (stock !== null && stock !== known.stock) {
      if (hasVariants) notes.push(say("Stock stays as it is: this product counts stock for each size and colour"));
      else stockChange = { from: known.stock, to: stock };
    }

    if (!known && !problems.length) {
      changes.sku = sku;
      changes.slug = freeSlug(read("Name"), sku);
    }
    const action = problems.length ? "problem" : !known ? "create" : Object.keys(changes).length || costChange ? "update" : "same";
    return { line, name: read("Name") || known?.name || "", sku, action, productId: known?._id ?? "", changes, notes, problems, stockChange, costChange };
  });

  return { rows, fileProblem: "" };
};
