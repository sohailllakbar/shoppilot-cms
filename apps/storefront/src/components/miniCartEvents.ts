export const cartAddedEvent = "shoppilot-cart-added";

/** Call after a successful "add to bag" (not after removals) to open the mini-cart. */
export const notifyCartAdded = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(cartAddedEvent));
  }
};
