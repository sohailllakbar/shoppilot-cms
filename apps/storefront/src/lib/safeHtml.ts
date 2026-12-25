/** Everything a store page may contain, with the attributes that are kept. All else is left out. */
const allowed: Record<string, string[]> = {
  A: ["href", "title"],
  IMG: ["src", "alt", "title", "width", "height"],
  TD: ["colspan", "rowspan"],
  TH: ["colspan", "rowspan", "scope"],
  OL: ["start"]
};
for (const tag of "H1 H2 H3 H4 H5 H6 P BR HR STRONG B EM I U S SMALL SUB SUP SPAN DIV UL LI DL DT DD BLOCKQUOTE PRE CODE TABLE CAPTION THEAD TBODY TFOOT TR FIGURE FIGCAPTION".split(" ")) allowed[tag] = [];

/** These go together with what is inside them. Any other unknown element only loses its tag, not its words. */
const removedWhole = new Set("SCRIPT STYLE IFRAME OBJECT EMBED TEMPLATE NOSCRIPT NOEMBED NOFRAMES SVG MATH TEXTAREA SELECT TITLE XMP PLAINTEXT AUDIO VIDEO CANVAS".split(" "));

const isSafeAddress = (value: string, schemes: string[]) => {
  try {
    return schemes.includes(new URL(value, window.location.origin).protocol);
  } catch {
    return false;
  }
};

const cleanElement = (element: Element) => {
  const tag = element.tagName.toUpperCase();
  if (removedWhole.has(tag)) return element.remove();
  cleanChildren(element);
  if (!Object.hasOwn(allowed, tag)) return element.replaceWith(...element.childNodes);

  for (const { name, value } of [...element.attributes]) {
    const isAddress = name === "href" || name === "src";
    const isFine = allowed[tag]!.includes(name) && (!isAddress || isSafeAddress(value, name === "src" ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]));
    if (!isFine) element.removeAttribute(name);
  }
};

const cleanChildren = (parent: ParentNode) => {
  for (const node of [...parent.childNodes]) {
    if (node.nodeType === Node.ELEMENT_NODE) cleanElement(node as Element);
    else if (node.nodeType !== Node.TEXT_NODE) node.remove();
  }
};

/**
 * Makes the HTML of a store page safe to show. The browser itself reads it, inside a template where
 * nothing runs or loads, and only known elements and attributes are kept. Searching the text for bad
 * words instead would always miss one more way of writing them.
 */
export const safeHtml = (html: string) => {
  const page = document.createElement("template");
  page.innerHTML = html;
  // A field named "childNodes" hides the real childNodes of its form, so names go before anything is read.
  for (const element of page.content.querySelectorAll("[name], [id]")) {
    for (const name of ["name", "id"]) Element.prototype.removeAttribute.call(element, name);
  }
  cleanChildren(page.content);
  return page.innerHTML;
};
