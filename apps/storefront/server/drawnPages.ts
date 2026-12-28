import { createHash } from "node:crypto";

/** What adverts and campaigns write behind an address. It says where a shopper came from, and changes nothing on the page. */
const tracker = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|ttclid|twclid|msclkid|yclid|srsltid|igshid|igsh|mc_cid|mc_eid|_ga|_gl)$/i;

export const withoutTrackers = (address: string) => {
  const [path = "", query] = address.split("?");
  const kept = query?.split("&").filter((part) => !tracker.test(part.split("=")[0]!));
  return kept?.length ? `${path}?${kept.join("&")}` : path;
};

/** The same words have the same mark, and one other letter gives another. */
export const markOf = (text: string) => createHash("sha1").update(text).digest("base64");

const keptMs = 30 * 1000;
const mostPages = 150;

/**
 * Keeps pages that were just drawn, because a crowd that comes from one advert opens one page. Drawing
 * takes this server's whole attention, so everybody else would wait for each of them.
 *
 * A page is only used again while its mark is the same: that is every answer it was drawn from, asked for
 * again each time. So a new price is on the page at once.
 */
export const makeDrawnPages = <TPage>(now: () => number = Date.now) => {
  const pages = new Map<string, { mark: string; drawnAt: number; page: Promise<TPage> }>();

  return (address: string, mark: string, draw: () => Promise<TPage>): Promise<TPage> => {
    const known = pages.get(address);
    if (known?.mark === mark && now() - known.drawnAt < keptMs) return known.page;

    const kept = { mark, drawnAt: now(), page: draw() };
    // The oldest goes first, so many made-up addresses cannot fill the memory.
    pages.delete(address);
    if (pages.size >= mostPages) pages.delete(pages.keys().next().value!);
    pages.set(address, kept);
    kept.page.catch(() => {
      if (pages.get(address) === kept) pages.delete(address);
    });
    return kept.page;
  };
};
