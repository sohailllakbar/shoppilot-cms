import type { HeroLink } from "./types";

/**
 * Destinations are stored as *what they point at* (a product slug, a page
 * path…) and turned into an `href` here, at render time. The same function runs
 * in the editor's validation, the API's contract tests and the storefront, so
 * "is this link safe and does it resolve" has exactly one answer.
 *
 * Only four shapes can ever come out: a root-relative path, a `#fragment`, an
 * `http(s)` URL, or `mailto:`/`tel:`. `javascript:`, `data:` and the
 * protocol-relative `//host` form all resolve to null.
 */

const slugPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;
const anchorPattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export const isInternalPath = (value: string): boolean =>
  value.startsWith("/") && !value.startsWith("//") && !/[\s\\]/.test(value) && value.length <= 300;

export const isSafeExternalUrl = (value: string): boolean => {
  if (/^https?:\/\/[^\s]+$/i.test(value)) return value.length <= 2000;
  if (/^mailto:[^\s]+$/i.test(value)) return value.length <= 320;
  if (/^tel:[+0-9().\-\s]+$/i.test(value)) return value.length <= 40;
  return false;
};

export const isExternalHref = (href: string): boolean => /^(https?:|mailto:|tel:)/i.test(href);

export const emptyLink = (): HeroLink => ({ type: "none", value: "", label: "" });

export const hrefForLink = (link: HeroLink | null | undefined): string | null => {
  if (!link) return null;
  const value = link.value.trim();

  switch (link.type) {
    case "none":
      return null;
    case "page":
      if (value.startsWith("/")) return isInternalPath(value) ? value : null;
      return slugPattern.test(value) ? `/pages/${value}` : null;
    case "product":
      return slugPattern.test(value) ? `/products/${value}` : null;
    case "collection":
      return slugPattern.test(value) ? `/collections/${value}` : null;
    case "category":
      return slugPattern.test(value) ? `/categories/${value}` : null;
    case "custom":
      if (isInternalPath(value) || isSafeExternalUrl(value)) return value;
      return null;
    case "anchor": {
      const id = value.replace(/^#/, "");
      return anchorPattern.test(id) ? `#${id}` : null;
    }
    default:
      return null;
  }
};

/** A plain-English reason the link can't be used yet, or null when it's fine. */
export const linkProblem = (link: HeroLink): string | null => {
  if (link.type === "none") return null;
  if (!link.value.trim()) {
    return link.type === "custom" ? "Enter a web address." : "Choose a destination.";
  }
  if (hrefForLink(link)) return null;
  if (link.type === "custom") {
    return "Use a full web address starting with https://, or a path starting with a single /.";
  }
  if (link.type === "anchor") return "Section IDs start with a letter and use only letters, numbers, - and _.";
  return "That destination isn't valid. Pick it again from the list.";
};

/** Reads an old free-text link ("/products/silk-dress") back into a typed destination. */
export const linkFromPath = (path: string): HeroLink => {
  const value = path.trim();
  if (!value) return emptyLink();

  const typed: Array<[string, HeroLink["type"]]> = [
    ["/products/", "product"],
    ["/collections/", "collection"],
    ["/categories/", "category"],
    ["/pages/", "page"]
  ];

  for (const [prefix, type] of typed) {
    if (value.startsWith(prefix) && slugPattern.test(value.slice(prefix.length))) {
      return { type, value: value.slice(prefix.length), label: value.slice(prefix.length) };
    }
  }

  if (value.startsWith("#")) return { type: "anchor", value: value.slice(1), label: value };
  if (isInternalPath(value)) return { type: "page", value, label: value };
  return { type: "custom", value, label: value };
};
