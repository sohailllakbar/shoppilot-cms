import { roundMoney } from "./money.js";
import { currentPrice, reducedPrice, type PricedProduct } from "./salePrices.js";

/** Either so many percent off, or a price of its own. The store shows the same price (packages/shared/src/setPrice.ts). */
export type SetTerms = { percent?: number | null; price?: number | null };

type SizedProduct = Pick<PricedProduct, "price" | "discountPrice"> & { variants?: Array<{ price?: number | null; discountPrice?: number | null; enabled?: boolean | null }> | null };

/** The price of the cheapest size. */
export const lowestPrice = (product: SizedProduct) => {
  const sizes = (product.variants ?? []).filter((variant) => variant.enabled !== false);
  return sizes.length ? Math.min(...sizes.map((variant) => currentPrice(product, variant))) : currentPrice(product);
};

/**
 * How much cheaper the products are together than one by one. A set with its own price is meant for the
 * cheapest sizes: a dearer size adds its difference, so it is never given away.
 */
export const setSaving = ({ percent, price }: SetTerms, products: Array<{ price: number; lowest: number }>) => {
  const apart = roundMoney(products.reduce((sum, product) => sum + product.price, 0));
  if (percent) return roundMoney(apart - reducedPrice(apart, percent));
  return roundMoney(Math.max(0, products.reduce((sum, product) => sum + product.lowest, 0) - (price ?? 0)));
};
