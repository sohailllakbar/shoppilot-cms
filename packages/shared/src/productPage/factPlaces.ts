import { t } from "../words";
import type { StoreType } from "../storeTypes";
import { attributeText, visibleAttributes, type AttributeValue } from "../productView";

/**
 * Where each answer of the owner stands on the product page. Most are one line in the table at the end.
 * These are not: a shopper decides by them, so they get a place and a shape of their own.
 */

type Fact = AttributeValue & { key: string; label: string };
export type PartLine = { title: string; text: string };
/** "pairs": a name with a sentence. "steps": one after the other. "trail": what comes first, then and last. */
export type ProductPart = { id: string; title: string; kind: "pairs" | "steps" | "trail" | "list"; lines: PartLine[] };

const shapes: Record<string, "pairs" | "steps" | "list"> = { "main-ingredients": "pairs", "how-to-use": "steps", "in-the-box": "list" };
const trail = ["top-notes", "middle-notes", "base-notes"];

/** One thing on each line. People also paste them with "1." or a dot in front. */
export const readLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•·–]|\d{1,2}[.)])\s+/, "").trim())
    .filter(Boolean);

/** "Vitamin C: makes the skin look brighter" */
const readPair = (line: string): PartLine => {
  const at = line.search(/:\s|\s[–—-]\s/);
  if (at < 1 || at > 60) return { title: line, text: "" };
  const text = line.slice(at + 1).replace(/^[\s–—-]+/, "").trim();
  return { title: line.slice(0, at).trim(), text: text.charAt(0).toUpperCase() + text.slice(1) };
};

const partOf = ({ key, label }: Fact, text: string): ProductPart | null => {
  const kind = shapes[key];
  if (!kind) return null;
  let lines = readLines(text);
  if (kind === "list" && lines.length === 1) lines = lines[0]!.split(/[,،]/).map((item) => item.trim()).filter(Boolean);
  // One sentence is not a list. It stands with the other texts.
  if (lines.length < 2 && !(kind === "pairs" && lines[0] && readPair(lines[0]).text)) return null;
  return { id: key, title: t(label), kind, lines: lines.map((line) => (kind === "pairs" ? readPair(line) : { title: "", text: line })) };
};

export const productParts = <Attribute extends Fact>(type: Pick<StoreType, "points">, product: { attributes?: Attribute[] }) => {
  const given = visibleAttributes(product);
  const answer = (key: string) => given.find((fact) => fact.key === key);
  const parts: ProductPart[] = [];
  const texts: Array<{ id: string; title: string; text: string }> = [];
  const table: Attribute[] = [];

  const notes = trail.flatMap((key) => answer(key) ?? []);
  // Two or three make a trail. A single one is a line in the table.
  const hasTrail = notes.length > 1;
  if (hasTrail) parts.push({ id: "notes", title: t("How it smells"), kind: "trail", lines: notes.map((note) => ({ title: t(note.label), text: attributeText(note) })) });

  const care = answer("care");
  for (const fact of given) {
    if (fact === care || (hasTrail && notes.includes(fact))) continue;
    const text = attributeText(fact);
    const part = partOf(fact, text);
    if (part) parts.push(part);
    else if (fact.type === "textarea") texts.push({ id: `fact-${fact.key}`, title: t(fact.label), text });
    else table.push(fact);
  }

  const points = type.points.flatMap((key) => {
    const fact = table.find((item) => item.key === key);
    return fact ? [{ key, label: t(fact.label), text: attributeText(fact) }] : [];
  });
  const fit = answer("fit");

  return {
    /** The few that count most, beside the price. */
    points,
    parts,
    texts,
    care: !care ? [] : Array.isArray(care.value) ? care.value.filter(Boolean).map((line) => t(line)) : readLines(attributeText(care)),
    /** "Runs small, take one size up" is only useful where the size is chosen. */
    sizeNote: fit && /\bsize\b/i.test(String(fit.value)) ? attributeText(fit) : "",
    // Everything is already beside the price: nobody needs to read it twice.
    table: table.every((fact) => type.points.includes(fact.key)) ? [] : table
  };
};
