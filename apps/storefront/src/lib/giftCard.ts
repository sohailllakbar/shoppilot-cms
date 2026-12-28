import { isGiftCode } from "@shoppilot/shared";

// The code of a gift card is as good as money. A link to a card carries it after the #, which a browser
// never sends to a server, and it leaves the address before anything else on the page can read it.

let fromLink = "";

/** Called once, before the first page is shown. */
export const takeCardFromAddress = () => {
  const { hash, pathname, search } = window.location;
  if (!/\/gift-card\/?$/.test(pathname) || !isGiftCode(hash)) return;
  fromLink = hash.slice(1);
  window.history.replaceState(window.history.state, "", `${pathname}${search}`);
};

export const cardFromLink = () => fromLink;

const key = "shoppilot_gift_card";

/** For this visit only, so the checkout already has it. Without storage the shopper types it once more. */
export const keepCard = (code: string) => {
  try {
    if (code) sessionStorage.setItem(key, code);
    else sessionStorage.removeItem(key);
  } catch {
    // Private windows may refuse.
  }
};

export const keptCard = () => {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
