import { cutAtPhotos, joinPhotos, type WrittenPart } from "@shoppilot/shared";

/** Puts a photo below the paragraph where the cursor stands. At the very beginning it goes above the text. */
export const withPhoto = (parts: WrittenPart[], at: { part: number; cursor: number }, photo: { src: string; alt: string }): string => {
  const words = parts[at.part];
  if (words?.kind !== "words") return joinPhotos([...parts, { kind: "photo", ...photo }, { kind: "words", text: "" }]);
  const next = words.text.slice(at.cursor).search(/\n[ \t]*\n/);
  const cut = at.cursor === 0 ? 0 : next < 0 ? words.text.length : at.cursor + next;
  const [before, after] = [words.text.slice(0, cut).trimEnd(), words.text.slice(cut).replace(/^\s*\n/, "")];
  return joinPhotos([...parts.slice(0, at.part), { kind: "words", text: before }, { kind: "photo", ...photo }, { kind: "words", text: after }, ...parts.slice(at.part + 1)]);
};

const isPhoto = (paragraph: string) => cutAtPhotos(paragraph).some((part) => part.kind === "photo");

/** Moves a photo over the paragraph above or below it. `photo` counts the photos from the top. */
export const withMovedPhoto = (text: string, photo: number, step: -1 | 1): string => {
  const paragraphs = joinPhotos(cutAtPhotos(text)).split(/\n[ \t]*(?:\n[ \t]*)+/).filter((paragraph) => paragraph.trim());
  const from = paragraphs.flatMap((paragraph, index) => (isPhoto(paragraph) ? [index] : []))[photo] ?? -1;
  const to = from + step;
  if (from < 0 || to < 0 || to >= paragraphs.length) return text;
  [paragraphs[from], paragraphs[to]] = [paragraphs[to]!, paragraphs[from]!];
  return paragraphs.join("\n\n");
};

const signs = /^(#{1,3}|[-*•]|\d+[.)]|>)\s+/;

/** Turns the chosen lines into a heading, points, steps or a quote, and back when they already are. */
export const withSign = (text: string, start: number, end: number, sign: string): { text: string; cursor: number } => {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = text.indexOf("\n", Math.max(end - (end > start ? 1 : 0), from));
  const to = lineEnd < 0 ? text.length : lineEnd;
  const isNumbers = sign === "1. ";
  const chosen = text.slice(from, to).split("\n");
  // Points with an empty line between them would be many lists of one.
  const lines = chosen.some((line) => line.trim()) && (isNumbers || sign === "- ") ? chosen.filter((line) => line.trim()) : chosen;
  const isOn = lines.every((line) => (isNumbers ? /^\d+[.)]\s/.test(line) : line.startsWith(sign)));
  let step = 0;
  const next = lines.map((line) => (!line.trim() && lines.length > 1 ? line : `${isOn ? "" : isNumbers ? `${++step}. ` : sign}${line.replace(signs, "")}`)).join("\n");
  // Another kind of block needs an empty line around it, or it is read as one with its neighbours.
  const [before, after] = [text.slice(0, from), text.slice(to)];
  const lead = !isOn && before && !before.endsWith("\n\n") ? "\n" : "";
  const tail = !isOn && after && !after.startsWith("\n\n") ? "\n" : "";
  return { text: `${before}${lead}${next}${tail}${after}`, cursor: from + lead.length + next.length };
};

/** The words alone, for one line in a list. */
export const plainWords = (text: string) =>
  text
    .replace(/<[^>]+>/g, "")
    .replace(/!\[[^\]\n]*\]\([^)\s]*\)/g, "")
    .replace(/\[([^\]\n]+)\]\([^)\s]*\)/g, "$1")
    .replace(/^(?:[#>*•-]+|\d+[.)])\s/gm, "")
    .trim();
