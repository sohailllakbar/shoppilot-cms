// Descriptions come as a web page. Here they are plain text, with an empty line between two parts and "•" before a point.

const letters: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bdquo: "„",
  laquo: "«", raquo: "»", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™", deg: "°", times: "×", frac12: "½", frac14: "¼", frac34: "¾", sup2: "²", sup3: "³", micro: "µ", euro: "€", pound: "£", cent: "¢", yen: "¥",
  eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", aacute: "á", agrave: "à", acirc: "â", auml: "ä", aring: "å", atilde: "ã", ccedil: "ç", iacute: "í", icirc: "î", iuml: "ï", ntilde: "ñ", oacute: "ó", ocirc: "ô", ouml: "ö", oslash: "ø", otilde: "õ", uacute: "ú", ugrave: "ù", ucirc: "û", uuml: "ü", szlig: "ß", zwj: "", zwnj: "", shy: ""
};

const letterOf = (code: number) => (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "");

export const decodeLetters = (text: string) =>
  text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z][a-z\d]{1,30}));/gi, (all, number?: string, hex?: string, name?: string) =>
    number ? letterOf(Number(number)) : hex ? letterOf(parseInt(hex, 16)) : letters[name!] ?? letters[name!.toLowerCase()] ?? all
  );

export type PlainText = { text: string; photos: string[]; hasVideo: boolean };

/** `keepsLines`: a new line in the source is a new line on the page, as in the files of the second platform. */
export const htmlToText = (html: string, keepsLines = false): PlainText => {
  const page = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const photos = [...page.matchAll(/<img\b[^>]*?\s(?:data-)?src\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi)].map((match) => decodeLetters((match[1] ?? match[2] ?? match[3] ?? "").trim()));
  const hasVideo = /<(iframe|video|embed|object)\b/i.test(page);
  const text = decodeLetters(
    (keepsLines ? page.replace(/\r\n?/g, "\n") : page.replace(/\s+/g, " "))
      // What page builders leave behind, such as [vc_row] or [gallery ids="1,2"].
      .replace(/\[\/?(?:[a-z]+_[a-z_\d]+|gallery|caption|embed|video|audio|playlist)\b[^\]]*\]/gi, " ")
      .replace(/<li\b[^>]*>/gi, "\n• ")
      .replace(/<br\b[^>]*>/gi, "\n")
      .replace(/<\/(?:td|th)\s*>/gi, " | ")
      .replace(/<\/tr\s*>/gi, "\n")
      .replace(/<\/?(?:p|h[1-6]|ul|ol|table|blockquote|hr|section|article)\b[^>]*>/gi, "\n\n")
      .replace(/<\/?div\b[^>]*>/gi, "\n")
      .replace(/<\/?[a-z][^>]*>/gi, "")
  );
  const tidy = text
    .replace(/[\u200b\u2060\ufeff]/g, "")
    .replace(/•\s+/g, "• ")
    .split("\n")
    .map((line) => line.replace(/[^\S\n]+/g, " ").replace(/(?:\s*\|)+\s*$/, "").trim())
    .filter((line) => line !== "•")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/(^|\n)(• [^\n]*)\n+(?=• )/g, "$1$2\n");
  return { text: tidy.trim(), photos: [...new Set(photos.filter(Boolean))], hasVideo };
};

/** Never in the middle of a word, and at the end of a line or a sentence when there is one near. */
export const cutText = (text: string, limit: number) => {
  if (text.length <= limit) return text;
  const start = text.slice(0, limit);
  const end = [start.lastIndexOf("\n"), start.lastIndexOf(". ") + 1, start.lastIndexOf(" ")].find((place) => place > limit * 0.8) ?? limit;
  return start.slice(0, end).trimEnd();
};
