export const openSearchEvent = "shoppilot-open-search";

/** Opens the search panel over the page the shopper is on. */
export const openSearchPanel = () => window.dispatchEvent(new Event(openSearchEvent));
