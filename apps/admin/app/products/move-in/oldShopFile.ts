import { say } from "@shoppilot/shared";
import { parseCsv } from "../spreadsheet/productFile";
import { htmlToText } from "./htmlText";

// Reads the product files of the two largest shop platforms, as their "Export" button writes them.
// The first one has a row for each size and each photo, held together by the last part of the web address.
// The second one has a row for the product and a row for each of its sizes, which names its parent.

export type OldVariant = {
  /** One for each choice of the product, in the same order. Empty: it counts for all of them. */
  values: string[];
  sku: string;
  price: number | null;
  /** What it costs in a sale. */
  salePrice: number | null;
  /** What the owner pays for one. */
  cost: number | null;
  /** Null: the file does not say how many there are. */
  stock: number | null;
  image: string;
};

export type OldProduct = {
  line: number;
  name: string;
  /** The last part of its old web address. The second platform does not write it down, so it is made from the name in the same way. */
  slug: string;
  sku: string;
  category: string;
  tags: string[];
  text: string;
  shortText: string;
  isVisible: boolean;
  isFeatured: boolean;
  options: Array<{ name: string; values: string[] }>;
  variants: OldVariant[];
  /** Pieces that were counted for all sizes together. */
  sharedStock: number | null;
  images: string[];
  details: Array<[label: string, value: string]>;
  seoTitle: string;
  seoText: string;
  /** What is different here, in words. */
  notes: string[];
  /** Why it cannot come along. */
  problem: string;
};

export type OldShop = {
  products: OldProduct[];
  /** The names of columns that have something in them, but no place here. */
  leftOut: string[];
  /** What is wrong with the files as a whole. */
  fileProblem: string;
};

type Row = { line: number; read: (column: string) => string };
type Table = { titles: Map<string, string>; rows: Row[] };

// The first platform gave its columns new names. Its old names are used here for both.
const newNames: Record<string, string> = {
  "url handle": "handle", description: "body (html)", "published on online store": "published", sku: "variant sku", price: "variant price", "compare-at price": "variant compare at price", "inventory tracker": "variant inventory tracker",
  "inventory quantity": "variant inventory qty", "continue selling when out of stock": "variant inventory policy", "product image url": "image src", "variant image url": "variant image",
  "option1 linkedto": "option1 linked to", "option2 linkedto": "option2 linked to", "option3 linkedto": "option3 linked to"
};

const readTable = (text: string): Table | null => {
  const [heading, ...lines] = parseCsv(text);
  if (!heading) return null;
  const plain = heading.cells.map((cell) => cell.trim().replace(/\s+/g, " ").toLowerCase());
  const isFirstPlatform = plain.includes("handle") || plain.includes("url handle");
  const titles = new Map<string, string>();
  const position = new Map<string, number>();
  plain.forEach((name, index) => {
    const column = (isFirstPlatform && newNames[name]) || name;
    if (!column || position.has(column)) return;
    position.set(column, index);
    titles.set(column, (heading.cells[index] ?? "").trim());
  });
  // The quote mark stops a spreadsheet from running the cell as a formula.
  return { titles, rows: lines.map(({ line, cells }) => ({ line, read: (column) => (cells[position.get(column) ?? -1] ?? "").trim().replace(/^'(?=[=+\-@])/, "") })) };
};

type Kind = "rows" | "parents" | "stock";
const kindOf = ({ titles }: Table): Kind | null => {
  const has = (...names: string[]) => names.every((name) => titles.has(name));
  if (has("handle", "title") && (has("variant price") || has("body (html)"))) return "rows";
  if (has("handle") && (has("location") || has("option1 value") || has("option 1 value") || has("on hand"))) return "stock";
  if (has("type", "name", "regular price")) return "parents";
  return null;
};

/** The file of another platform, so that the page for our own files can point here. */
export const isOldShopFile = (text: string) => {
  const table = readTable(text);
  return Boolean(table && kindOf(table));
};

/** "1499.00" or, in some languages, "19,99". These files have no mark for thousands, but a spreadsheet may add it. */
const readPrice = (value: string) => {
  const text = value.replace(/\s/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return Number(text.replace(/,/g, ""));
  return /^\d+([.,]\d+)?$/.test(text) ? Math.round(Number(text.replace(",", ".")) * 100) / 100 : null;
};
/** Sold more than there were gives a number below zero. */
const readPieces = (value: string) => (/^-?\d+([.,]\d+)?$/.test(value) ? Math.max(0, Math.floor(Number(value.replace(",", ".")))) : null);

const isYes = (value: string) => /^(true|1|yes)$/i.test(value);
const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
const firstCapital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Links without "https:", and those with spaces, are repaired. What is no link at all goes. */
const readLink = (value: string) => {
  const link = value.trim().replace(/^\/\//, "https://").replace(/ /g, "%20");
  return /^https?:\/\/[^\s/]+\.[^\s/]+\//i.test(link) && URL.canParse(link) ? link : "";
};
const linksFrom = (value: string) => value.split(/,(?=\s*(?:https?:)?\/\/)/).map(readLink);

/** "Clothing > Hoodies" and a name with a comma in it, which has a "\" in front. */
const splitNames = (value: string) => value.split(/(?<!\\),/).map((name) => name.replace(/\\,/g, ",").trim()).filter(Boolean);

const descriptionOf = (html: string, keepsLines = false) => {
  const { text, photos, hasVideo } = htmlToText(html, keepsLines);
  return { text, photos: unique(photos.map(readLink)), notes: hasVideo ? ["There was a video in the text. It did not come along."] : [] };
};

/** Pieces of each size, from the separate stock file. A shop with several places has a row for each place. */
type Counted = Map<string, number>;
const stockKey = (handle: string, values: string[]) => [handle, ...values.map((value) => (/^default title$/i.test(value) ? "" : value))].map((part) => part.trim().toLowerCase()).join("\n");
const optionCell = (row: Row, number: number) => row.read(`option${number} value`) || row.read(`option ${number} value`);
const knownInStock = /^(handle|title|sku|hs code|coo|location|bin name|incoming|unavailable|committed|available|on hand|option ?\d (name|value)|variant packed .*)\b/;

const readStock = (tables: Table[]): Counted => {
  const counted: Counted = new Map();
  for (const { titles, rows } of tables) {
    const columns = [...titles.keys()];
    const one = columns.find((name) => /^available\b/.test(name)) ?? columns.find((name) => /^on hand \(current\)/.test(name)) ?? columns.find((name) => /^on hand\b/.test(name));
    // Without such a column, each place has a column with its own name.
    const from = one ? [one] : columns.filter((name) => !knownInStock.test(name));
    let handle = "";
    for (const row of rows) {
      handle = row.read("handle") || handle;
      const key = stockKey(handle, [1, 2, 3].map((number) => optionCell(row, number)));
      const pieces = from.map((column) => readPieces(row.read(column))).filter((number) => number !== null);
      if (pieces.length) counted.set(key, (counted.get(key) ?? 0) + pieces.reduce((sum, number) => sum + number, 0));
    }
  }
  return counted;
};

const extraColumn = /^(.+?) \(product\.metafields\.([^)]+)\)$/;
/** "navy-blue; off-white" is how the first platform writes a choice from its own lists. */
const readable = (value: string) => value.split(";").map((part) => firstCapital(part.trim().replace(/-\d+$/, "").replace(/-/g, " "))).filter(Boolean).join(", ");

const readRowsPlatform = ({ titles, rows }: Table, counted: Counted | null): OldProduct[] => {
  const groups = new Map<string, Row[]>();
  let handle = "";
  for (const row of rows) {
    handle = row.read("handle") || handle;
    if (handle) groups.set(handle, [...(groups.get(handle) ?? []), row]);
  }
  const brands = new Set([...groups.values()].flatMap((group) => group.map((row) => row.read("vendor"))).filter(Boolean));
  const extras = [...titles].flatMap(([column, title]) => {
    const [, label, key] = extraColumn.exec(title) ?? [];
    return label && key && !key.startsWith("reviews.") ? [{ column, label, key }] : [];
  });

  return [...groups].map(([slug, group]): OldProduct => {
    const first = group.find((row) => row.read("title")) ?? group[0]!;
    const read = first.read;
    const sizes = group.filter((row) => optionCell(row, 1) || row.read("variant price") || row.read("variant sku"));
    const numbers = [1, 2, 3].filter((number) => sizes.some((row) => optionCell(row, number)));
    // Every product has a choice there. Without real choices it is called "Title".
    const isPlain = numbers.length <= 1 && sizes.length <= 1 && /^(title|)$/i.test(read("option1 name"));
    const used = isPlain ? [] : numbers;
    const linked = new Set(used.map((number) => read(`option${number} linked to`).replace(/^product\.metafields\./, "")).filter(Boolean));
    const valueOf = (row: Row, number: number) => (read(`option${number} linked to`) ? readable(optionCell(row, number)) : optionCell(row, number));
    const { text, photos, notes } = descriptionOf(read("body (html)"));
    const images = group
      .map((row, index) => ({ link: readLink(row.read("image src")), place: Number(row.read("image position")) || index + 1 }))
      .sort((a, b) => a.place - b.place)
      .map(({ link }) => link);

    const variants = (sizes.length ? sizes : [first]).map((row): OldVariant => {
      const now = readPrice(row.read("variant price"));
      const before = readPrice(row.read("variant compare at price"));
      const isReduced = now !== null && before !== null && before > now;
      const inFile = readPieces(row.read("variant inventory qty"));
      const fromStockFile = counted?.get(stockKey(slug, [1, 2, 3].map((number) => optionCell(row, number)))) ?? null;
      const isCounted = Boolean(row.read("variant inventory tracker")) || fromStockFile !== null;
      const goesOn = /^continue$/i.test(row.read("variant inventory policy"));
      const pieces = fromStockFile ?? inFile;
      return {
        values: used.map((number) => valueOf(row, number)),
        sku: row.read("variant sku"),
        price: isReduced ? before : now,
        salePrice: isReduced ? now : null,
        cost: readPrice(row.read("cost per item")),
        // Something that is always for sale has no number there, or one that says nothing.
        stock: !isCounted || (goesOn && !pieces) ? null : pieces,
        image: readLink(row.read("variant image"))
      };
    });
    const brand = brands.size > 1 ? read("vendor") : "";
    const details = extras
      .filter(({ key }) => !linked.has(key))
      .map(({ column, label, key }): [string, string] => {
        const value = read(column);
        return [label, /^(gid:|[[{])/.test(value) ? "" : key.startsWith("shopify.") ? readable(value) : value.replace(/\s*;\s*/g, ", ")];
      });

    return {
      line: first.line,
      name: read("title"),
      slug,
      sku: variants.length === 1 ? variants[0]?.sku ?? "" : "",
      category: read("type") || read("product category").split(">").at(-1)!.trim(),
      tags: splitNames(read("tags")),
      text,
      shortText: "",
      isVisible: !/^(draft|archived|unlisted)$/i.test(read("status")) && !/^(false|0)$/i.test(read("published")),
      isFeatured: false,
      options: used.map((number) => ({ name: read(`option${number} name`) || `Choice ${number}`, values: unique(variants.map(({ values }) => values[used.indexOf(number)] ?? "")) })),
      variants,
      sharedStock: null,
      images: unique([...images, ...variants.map(({ image }) => image), ...photos]),
      details: ([["Brand", brand], ...details] as Array<[string, string]>).filter(([, value]) => value),
      seoTitle: read("seo title"),
      seoText: read("seo description"),
      notes,
      problem: !read("title") ? "It has no name in the file." : isYes(read("gift card")) ? "It is a gift card. You make your own under Products → Gift cards and credit." : ""
    };
  });
};

/** The way the second platform makes an address from a name. */
const addressFromName = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&[^;\s]+;/g, "").replace(/[./_–—]/g, "-").replace(/[^a-z\d\s-]/g, "").trim().replace(/[\s-]+/g, "-").replace(/^-|-$/g, "");

const readParentsPlatform = ({ titles, rows }: Table, now: Date): OldProduct[] => {
  const attributeNumbers = [...titles.keys()].flatMap((name) => /^attribute (\d+) name$/.exec(name)?.[1] ?? []);
  const attributesOf = (row: Row) =>
    attributeNumbers
      .map((number) => ({ name: row.read(`attribute ${number} name`), values: unique(splitNames(row.read(`attribute ${number} value(s)`))), isShown: row.read(`attribute ${number} visible`) !== "0" }))
      .filter(({ name }) => name);
  const typesOf = (row: Row) => row.read("type").toLowerCase().split(",").map((type) => type.trim());
  const isSize = (row: Row) => typesOf(row).includes("variation");
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

  const parents = rows.filter((row) => !isSize(row) && (row.read("name") || row.read("sku")));
  const sizesOf = new Map<Row, Row[]>();
  const byName = new Map(parents.flatMap((row): Array<[string, Row]> => [[`id:${row.read("id")}`, row], ...(row.read("sku") ? [[row.read("sku").toLowerCase(), row] as [string, Row]] : [])]));
  for (const row of rows.filter(isSize)) {
    const parent = byName.get(row.read("parent").toLowerCase());
    if (parent) sizesOf.set(parent, [...(sizesOf.get(parent) ?? []), row]);
  }

  const lost = rows.filter((row) => isSize(row) && !byName.has(row.read("parent").toLowerCase()));

  const pricesOf = (row: Row) => {
    const price = readPrice(row.read("regular price"));
    const sale = readPrice(row.read("sale price"));
    const day = (column: string) => (row.read(column) ? new Date(row.read(column)) : null);
    const [starts, ends] = [day("date sale price starts"), day("date sale price ends")];
    const isLater = Boolean(starts && starts > now);
    const isOver = Boolean(ends && ends < now);
    const isReduced = price !== null && sale !== null && sale < price && !isLater && !isOver;
    const note = price === null || sale === null || isOver ? "" : isLater ? "It has a sale price that starts later. Please make that sale here." : isReduced && ends ? `The sale price ended by itself on ${row.read("date sale price ends").slice(0, 10)}. Here it stays until you change it.` : "";
    return { price, salePrice: isReduced ? sale : null, note };
  };
  const stockOf = (row: Row) => {
    const pieces = readPieces(row.read("stock"));
    const goesOn = /^(1|notify)$/i.test(row.read("backorders allowed?"));
    if (pieces !== null) return goesOn && !pieces ? null : pieces;
    return row.read("in stock?") === "0" ? 0 : null;
  };

  const readParent = (row: Row): OldProduct => {
    const read = row.read;
    const types = typesOf(row);
    const children = sizesOf.get(row) ?? [];
    const ownAttributes = attributesOf(row);
    const childAttributes = children.map(attributesOf);
    const isChoice = (name: string) => childAttributes.some((list) => list.some((attribute) => same(attribute.name, name)));
    const names = unique([...ownAttributes.map(({ name }) => name), ...childAttributes.flat().map(({ name }) => name)].filter(isChoice)).filter((name, index, all) => all.findIndex((other) => same(other, name)) === index);
    const options = names.map((name) => ({ name, values: unique([...(ownAttributes.find((attribute) => same(attribute.name, name))?.values ?? []), ...childAttributes.flatMap((list) => list.find((attribute) => same(attribute.name, name))?.values[0] ?? [])]) }));

    const long = descriptionOf(read("description").replace(/(?<!\\)\\n/g, "\n").replace(/\\\\n/g, "\\n"), true);
    const short = descriptionOf(read("short description").replace(/(?<!\\)\\n/g, "\n").replace(/\\\\n/g, "\\n"), true);
    const own = pricesOf(row);
    const variants = children.length
      ? children.map((child, index): OldVariant => ({
          values: names.map((name) => childAttributes[index]?.find((attribute) => same(attribute.name, name))?.values[0] ?? ""),
          sku: child.read("sku"),
          price: pricesOf(child).price,
          salePrice: pricesOf(child).salePrice,
          cost: readPrice(child.read("cost of goods")) ?? readPrice(read("cost of goods")),
          stock: child.read("published") === "0" ? 0 : stockOf(child),
          image: linksFrom(child.read("images"))[0] ?? ""
        }))
      : [{ values: [], sku: read("sku"), price: own.price, salePrice: own.salePrice, cost: readPrice(read("cost of goods")), stock: stockOf(row), image: "" }];

    const paths = splitNames(read("categories")).map((path) => path.split(">").map((name) => name.trim()).filter(Boolean)).filter((path) => !same(path.join(), "uncategorized"));
    const main = paths.reduce<string[]>((best, path) => (path.length > best.length ? path : best), []);
    const others = unique(paths.flatMap((path) => path.at(-1) ?? []).filter((name) => !main.includes(name)));
    const isHiddenInLists = /^(hidden|search)$/i.test(read("visibility in catalog"));
    const address = read("external url");
    return {
      line: row.line,
      name: read("name"),
      slug: addressFromName(read("name")),
      sku: read("sku"),
      category: main.at(-1) ?? "",
      tags: unique([...splitNames(read("tags")), ...others]),
      text: long.text,
      shortText: short.text,
      isVisible: (read("published") === "1" || !titles.has("published")) && !isHiddenInLists,
      isFeatured: isYes(read("is featured?")),
      options: options.filter(({ values }) => values.length),
      variants: variants.map((variant) => ({ ...variant, values: variant.values.filter((_, index) => options[index]?.values.length) })),
      // The pieces of all sizes together stand in the row of the product.
      sharedStock: children.length && children.every((child) => readPieces(child.read("stock")) === null) ? readPieces(read("stock")) : null,
      images: unique([...linksFrom(read("images")), ...variants.map(({ image }) => image), ...short.photos, ...long.photos]),
      details: ([["Brand", splitNames(read("brands")).join(", ")], ...ownAttributes.filter(({ name, isShown }) => isShown && !isChoice(name)).map(({ name, values }) => [name, values.join(", ")])] as Array<[string, string]>).filter(([, value]) => value),
      seoTitle: "",
      seoText: "",
      notes: unique([
        ...long.notes,
        ...short.notes,
        own.note,
        ...children.map((child) => pricesOf(child).note),
        others.length ? `It was also in: ${others.join(", ")}. A product has one category here, so these are tags now.` : "",
        isHiddenInLists && read("published") === "1" ? "Your old shop did not show it in its lists, so it is hidden here." : "",
        types.includes("virtual") ? say("Your old shop did not send this in a parcel. Here every order has a delivery.") : ""
      ]),
      problem: !read("name")
        ? "It has no name in the file."
        : types.includes("grouped")
          ? "It is a group of other products. You can sell some together under Offers."
          : types.includes("external")
            ? `It is sold on another website${address ? ` (${address.slice(0, 80)})` : ""}.`
            : types.includes("downloadable")
              ? say("It is a file to download. This shop sends parcels.")
              : ""
    };
  };
  return [...parents.map(readParent), ...lost.map((row) => ({ ...readParent(row), problem: "This is one size of a product that is not in the file." }))];
};

// Read, or of no use in another shop.
const usedColumns: Record<"rows" | "parents", RegExp> = {
  rows: /^(cost per item|handle|title|body \(html\)|product category|type|tags|published|status|variant sku|option\d (name|value|linked to)|variant (price|compare at price|inventory (tracker|qty|policy)|fulfillment service|requires shipping|taxable|image|weight unit)|image (src|position)|gift card|seo (title|description)|charge tax|weight unit for display|requires shipping|fulfillment service|google shopping \/ (custom product|condition)|packed product dimension unit)$/,
  parents: /^(cost of goods|id|type|sku|name|published|is featured\?|visibility in catalog|short description|description|date sale price (starts|ends)|tax status|in stock\?|stock|low stock amount|backorders allowed\?|sold individually\?|allow customer reviews\?|sale price|regular price|categories|brands|tags|images|download limit|download expiry days|parent|grouped products|external url|button text|position|attribute \d+ (name|value\(s\)|visible|global|default)|meta: _.*)$/
};

const leftOutOf = ({ titles, rows }: Table, kind: "rows" | "parents") => {
  const isEmpty = (value: string) => /^(|0+([.,]0+)?|false|n\/a|default|parent)$/i.test(value);
  const names = [...titles].flatMap(([column, title]) => {
    const values = rows.map((row) => row.read(column)).filter((value) => !isEmpty(value));
    if (!values.length || usedColumns[kind].test(column)) return [];
    if (kind === "rows" && column === "vendor") return new Set(values).size > 1 ? [] : [`${title} (the same everywhere)`];
    if (extraColumn.test(title)) return values.some((value) => /^(gid:|[[{])/.test(value)) || title.includes("metafields.reviews.") ? [title.replace(extraColumn, "$1")] : [];
    // Many columns of one kind become one name.
    return [/^google shopping/.test(column) ? "Google Shopping" : /^meta:/.test(column) ? "Extra fields of plugins" : /^(length|width|height|packed product|packed)\b/.test(column) ? say("Size of the parcel") : /^unit price/.test(column) ? "Unit price" : title.replace(/^Variant /, "")];
  });
  return unique(names).map(firstCapital);
};

export const readOldShop = (files: Array<{ name: string; text: string }>, now = new Date()): OldShop => {
  const nothing = (fileProblem: string): OldShop => ({ products: [], leftOut: [], fileProblem });
  const read = files.map(({ name, text }) => {
    const table = readTable(text);
    return { name, table, kind: table && kindOf(table) };
  });
  const unknown = read.find(({ kind }) => !kind);
  if (unknown) return nothing(`“${unknown.name}” is not a product file that we know. Please use the file from the Export button of your old shop, just as it comes, as CSV and in English.`);

  const tables = (kind: Kind) => read.flatMap((file) => (file.kind === kind && file.table ? [file.table] : []));
  const [rows, parents, stock] = [tables("rows"), tables("parents"), tables("stock")];
  if (!rows.length && !parents.length) return nothing("This is only the stock. Please choose the file with the products too, both at the same time.");

  const counted = stock.length ? readStock(stock) : null;
  // A large shop comes in several files, and the sizes of one product can be in two of them.
  const join = (list: Table[]): Table => ({ titles: new Map(list.flatMap(({ titles }) => [...titles])), rows: list.flatMap((table) => table.rows) });
  const [first, second] = [join(rows), join(parents)];
  const products = [...readRowsPlatform(first, counted), ...readParentsPlatform(second, now)];
  if (!products.length) return nothing("There are no products in this file.");
  return { products, leftOut: unique([...leftOutOf(first, "rows"), ...leftOutOf(second, "parents")]), fileProblem: "" };
};
