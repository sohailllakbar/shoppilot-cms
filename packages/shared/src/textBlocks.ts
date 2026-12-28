/** One part of a page with text, such as "About us". */
export type TextBlock = { kind: "heading"; text: string } | { kind: "quote"; text: string } | { kind: "text"; text: string } | { kind: "list"; lines: string[] } | { kind: "numbers"; lines: string[] };

/** Text that somebody pasted with HTML tags in it. It is shown as HTML, not in blocks. */
export const isHtml = (text: string) => /<\/?[a-z][\s\S]*>/i.test(text);

/**
 * Reads the simple signs an owner can write: "## " starts a heading, "- " a point, "1. " a step and "> " a quote.
 * An empty line starts a new block. The store and the preview in the admin both use this, so they always agree.
 */
export const textBlocks = (text: string): TextBlock[] =>
  text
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
      if (lines.every((line) => /^[-*•]\s+/.test(line))) return [{ kind: "list", lines: lines.map((line) => line.replace(/^[-*•]\s+/, "")) }];
      if (lines.every((line) => /^\d+[.)]\s+/.test(line))) return [{ kind: "numbers", lines: lines.map((line) => line.replace(/^\d+[.)]\s+/, "")) }];
      if (lines[0]?.startsWith(">")) return [{ kind: "quote", text: lines.map((line) => line.replace(/^>\s?/, "")).join("\n") }];
      return [{ kind: "text", text: lines.join("\n") }];
    });
