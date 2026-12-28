/**
 * The price of products that are cheaper together. The API works out every bag and order with the same
 * rule (utils/setPrice.ts); a test keeps the two equal.
 */
type Price = number | null | undefined;
type Priced = { price: number; discountPrice?: Price; variants?: Array<{ price?: Price; discountPrice?: Price; enabled?: boolean | null }> | null };

/** Either so many percent off, or a price of its own. */
export type SetTerms = { percent?: number | null; price?: number | null };

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** What a shopper pays now for a product, or for one size of it. */
export const priceNow = (product: Priced, variant?: { price?: Price; discountPrice?: Price } | null): number =>
  variant?.price != null ? variant.discountPrice ?? variant.price : product.discountPrice ?? product.price;

/** The price of the cheapest size. */
export const lowestPrice = (product: Priced) => {
  const sizes = (product.variants ?? []).filter((variant) => variant.enabled !== false);
  return sizes.length ? Math.min(...sizes.map((variant) => priceNow(product, variant))) : priceNow(product);
};

/**
 * How much cheaper the products are together than one by one. A set with its own price is meant for the
 * cheapest sizes: a dearer size adds its difference, so it is never given away.
 */
export const setSaving = ({ percent, price }: SetTerms, products: Array<{ price: number; lowest: number }>) => {
  const apart = round(products.reduce((sum, product) => sum + product.price, 0));
  if (percent) {
    // Rounded in favour of the shopper, and large round prices stay round, as in a sale.
    const cents = Math.floor((Math.round(apart * 100) * (100 - percent)) / 100);
    return round(apart - (Number.isInteger(apart) && apart >= 100 ? Math.floor(cents / 100) : cents / 100));
  }
  return round(Math.max(0, products.reduce((sum, product) => sum + product.lowest, 0) - (price ?? 0)));
};
