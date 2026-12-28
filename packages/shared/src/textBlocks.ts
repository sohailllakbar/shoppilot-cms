/** One part of a page with text, such as "About us". */
export type TextBlock =
  | { kind: "heading"; text: string }
  | { kind: "quote"; text: string }
  | { kind: "text"; text: string }
  | { kind: "list"; lines: string[] }
  | { kind: "numbers"; lines: string[] }
  | { kind: "photo"; src: string; alt: string };

/** Text that somebody pasted with HTML tags in it. It is shown as HTML, not in blocks. */
export const isHtml = (text: string) => /<\/?[a-z][\s\S]*>/i.test(text);

// The address ends at the first space or bracket, so one with brackets in it is written with %28 and %29.
const photoLine = /^!\[([^\]\n]*)\]\((https?:\/\/[^\s()]+)\)$/;
const photoLines = /^[ \t]*(!\[[^\]\n]*\]\(https?:\/\/[^\s()]+\))[ \t\u200e]*$/gm;

/** The line that shows a photo inside a text. */
export const photoSign = (src: string, alt: string) => `![${alt.replace(/[[\]\n]/g, " ").trim()}](${src.trim().replace(/\(/g, "%28").replace(/\)/g, "%29")})`;

/** A link inside a text. */
export const linkSign = (href: string, words: string) => `[${words.replace(/[[\]\n]/g, " ").trim()}](${href.trim().replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29")})`;

/** An English text on a page from right to left has invisible marks at its ends (answerWords.ts). In front of a sign they would hide it. */
const withoutMarks = (text: string) => text.replace(/^\u200e(?=#{1,3}\s|[-*•>]\s|\d+[.)]\s|!\[)/gm, "");

/**
 * Reads the simple signs an owner can write: "## " starts a heading, "- " a point, "1. " a step and "> " a quote,
 * and "![what it shows](address)" on a line of its own is a photo. An empty line starts a new block.
 * The store and the preview in the admin both use this, so they always agree.
 */
export const textBlocks = (text: string): TextBlock[] =>
  withoutMarks(text)
    .replace(photoLines, "\n$1\n")
    .split(/\r?\n[ \t]*(?:\r?\n[ \t]*)+/)
    .map((block) => block.trim())
    .filter(Boolean)
    .flatMap((block): TextBlock[] => {
      const lines = block.split(/\r?\n/).map((line) => line.trim());
      const heading = /^#{1,3}\s+(.*)$/.exec(lines[0] ?? "");
      if (heading) {
        // What stands right below a heading belongs to the text, also without an empty line between them.
        const rest = lines.slice(1).join("\n");
        return [{ kind: "heading", text: heading[1] ?? "" }, ...(rest ? textBlocks(rest) : [])];
      }
      const photo = photoLine.exec(block);
      if (photo) return [{ kind: "photo", src: photo[2] ?? "", alt: (photo[1] ?? "").trim() }];
      if (lines.every((line) => /^[-*•]\s+/.test(line))) return [{ kind: "list", lines: lines.map((line) => line.replace(/^[-*•]\s+/, "")) }];
      if (lines.every((line) => /^\d+[.)]\s+/.test(line))) return [{ kind: "numbers", lines: lines.map((line) => line.replace(/^\d+[.)]\s+/, "")) }];
      if (lines[0]?.startsWith(">")) return [{ kind: "quote", text: lines.map((line) => line.replace(/^>\s?/, "")).join("\n") }];
      return [{ kind: "text", text: lines.join("\n") }];
    });

export type TextPart = string | { words: string; href: string };

/** Finds the links in a line: "[our rings](/collections/rings)". Only addresses that a shop would link to. */
export const textParts = (text: string): TextPart[] => {
  const parts: TextPart[] = [];
  let from = 0;
  for (const found of text.matchAll(/(!?)\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:|tel:|#|\/(?!\/))[^\s()]*)\)/gi)) {
    if (found[1]) continue;
    if (found.index > from) parts.push(text.slice(from, found.index));
    parts.push({ words: found[2] ?? "", href: found[3] ?? "" });
    from = found.index + found[0].length;
  }
  if (from < text.length) parts.push(text.slice(from));
  return parts;
};

export type WrittenPart = { kind: "words"; text: string } | { kind: "photo"; src: string; alt: string };

/** A text cut at its photos, for the editor. There are always words before, between and after them, sometimes empty ones. */
export const cutAtPhotos = (text: string): WrittenPart[] => {
  const parts: WrittenPart[] = [];
  let words: string[] = [];
  const close = () => {
    parts.push({ kind: "words", text: words.join("\n") });
    words = [];
  };
  for (const line of text.split(/\r?\n/)) {
    const photo = photoLine.exec(line.trim());
    if (!photo) {
      words.push(line);
      continue;
    }
    // The empty line before a photo belongs to the photo.
    if (words.length > 1 && words.at(-1) === "") words.pop();
    close();
    parts.push({ kind: "photo", src: photo[2] ?? "", alt: photo[1] ?? "" });
  }
  close();
  // And so does the one after it.
  return parts.map((part, index) => (index && part.kind === "words" ? { ...part, text: part.text.replace(/^\n/, "") } : part));
};

export const joinPhotos = (parts: WrittenPart[]): string => parts.map((part) => (part.kind === "photo" ? photoSign(part.src, part.alt) : part.text)).join("\n\n");
