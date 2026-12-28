import { toCsv } from "../lib/csv";
import { parseCsv } from "../products/spreadsheet/productFile";
import { fieldName, type ShopText } from "./types";

// The spreadsheet for a translator: one line for each text, and they fill in the last column.

/** Excel keeps no more than this in one cell, and would cut the text without a word. */
const longestCell = 32_000;

export const writeTextFile = (texts: ShopText[], languages: readonly [first: string, second: string]) =>
  toCsv([["Where", "What", ...languages], ...texts.filter(({ source, text }) => source.length <= longestCell && text.length <= longestCell).map(({ where, field, source, text }) => [where, fieldName(field), source, text])]);

/** Excel changes the ends of lines, and the file puts a quote mark before what looks like a formula. */
const plain = (text: string) => text.replace(/^'(?=[=+\-@\t])/, "").replace(/\r\n?/g, "\n").trim();

export type TextFileResult = {
  /** New or changed, ready to save. */
  changes: Array<{ source: string; text: string }>;
  /** Not in the shop any more, or changed since the file was made. */
  unknown: number;
  problem: string;
};

export const readTextFile = (file: string, texts: ShopText[]): TextFileResult => {
  const nothing = { changes: [], unknown: 0 };
  const [heading, ...lines] = parseCsv(file);
  if (!heading || heading.cells.length < 4 || heading.cells[0]?.trim() !== "Where") return { ...nothing, problem: "This is not the file from this page. Please get the file here first, and fill in its last column." };
  const here = new Map(texts.map((each) => [plain(each.source), each]));
  const changes = new Map<string, string>();
  let unknown = 0;
  let isBroken = false;
  for (const { cells } of lines) {
    const text = plain(cells[3] ?? "");
    // An empty cell is one that nobody has written yet. It never takes a translation away.
    if (!text) continue;
    // Saved in an old format, every letter of Urdu and Arabic becomes a question mark.
    if (/\?{2}/.test(text) && !/[\p{L}\p{N}]/u.test(text)) isBroken = true;
    const found = here.get(plain(cells[2] ?? ""));
    if (!found) unknown += 1;
    else if (plain(found.text) !== text) changes.set(found.source, text);
  }
  if (isBroken) return { ...nothing, problem: "The letters in this file are lost. In Excel, choose “Save as”, then “CSV UTF-8”, and bring that file." };
  return { changes: [...changes].map(([source, text]) => ({ source, text })), unknown, problem: "" };
};

const mostAtOnce = 200;
/** The store takes up to 1 MB in one go, and one letter of Urdu or Arabic is two bytes. */
const mostLetters = 300_000;

/** In parts that the store takes in one go. */
export const inParts = <Item extends { source: string; text: string }>(items: Item[]): Item[][] => {
  const parts: Item[][] = [];
  let letters = Infinity;
  for (const item of items) {
    const length = item.source.length + item.text.length;
    if (letters + length > mostLetters || parts.at(-1)!.length >= mostAtOnce) {
      parts.push([]);
      letters = 0;
    }
    parts.at(-1)!.push(item);
    letters += length;
  }
  return parts;
};
