import type { Product } from "../lib/storefront";

export const quickAddEvent = "shoppilot-quick-add";

/** Opens the size and colour picker for a product without leaving the page. */
export const openQuickAdd = (product: Product) => {
  window.dispatchEvent(new CustomEvent<Product>(quickAddEvent, { detail: product }));
};
