type Price = number | null | undefined;
type OwnPrices = { discountPrice?: Price; variants?: Array<{ id: string; discountPrice?: Price }> | null };

export type PricedProduct = {
  price: number;
  discountPrice?: Price;
  variants?: Array<{ id: string; price?: Price; discountPrice?: Price }> | null;
  saleEndsAt?: Date | null;
  /** What the owner typed, kept while a sale decides the prices. */
  sale?: (OwnPrices & { id: unknown; name: string; percent: number }) | null;
};

export type RunningSale = { id: string; name: string; percent: number; endDate: Date | null };

/**
 * The price after so many percent off, always rounded down, so "20% off" is never less than that.
 * Large round prices stay round: nobody wants to pay Rs 1,599.20.
 */
export const reducedPrice = (price: number, percent: number) => {
  const cents = Math.floor((Math.round(price * 100) * (100 - percent)) / 100);
  return Number.isInteger(price) && price >= 100 ? Math.floor(cents / 100) : cents / 100;
};

/** The sale price the owner typed for a product and its sizes, whatever a sale has made of them. */
export const ownPrices = (product: PricedProduct) => {
  const own = product.sale ?? product;
  const variants = new Map((own.variants ?? []).map((variant) => [variant.id, variant.discountPrice ?? null]));
  return { discountPrice: own.discountPrice ?? null, variant: (id: string) => variants.get(id) ?? null };
};

/**
 * What has to be saved so that this product has the prices of the sale, or its own prices again when
 * there is no sale. Nothing when it already has them. A lower price of its own always stays.
 */
export const salePriceChanges = (product: PricedProduct, sale: RunningSale | null): Record<string, unknown> | null => {
  const own = ownPrices(product);
  const variants = product.variants ?? [];
  let isReduced = false;
  const shopperPrice = (price: Price, ownPrice: number | null) => {
    if (!sale || price === null || price === undefined) return ownPrice;
    const reduced = reducedPrice(price, sale.percent);
    if (ownPrice !== null && ownPrice <= reduced) return ownPrice;
    isReduced = true;
    return reduced;
  };

  const changes: Record<string, unknown> = {};
  const discountPrice = shopperPrice(product.price, own.discountPrice);
  if (discountPrice !== (product.discountPrice ?? null)) changes.discountPrice = discountPrice;
  variants.forEach((variant, index) => {
    const price = shopperPrice(variant.price, own.variant(variant.id));
    if (price !== (variant.discountPrice ?? null)) changes[`variants.${index}.discountPrice`] = price;
  });

  const saleEndsAt = sale && isReduced ? sale.endDate : null;
  if ((product.saleEndsAt?.getTime() ?? null) !== (saleEndsAt?.getTime() ?? null)) changes.saleEndsAt = saleEndsAt;

  if (!sale) {
    if (product.sale) changes.sale = null;
  } else if (!product.sale || String(product.sale.id) !== sale.id || product.sale.name !== sale.name || product.sale.percent !== sale.percent) {
    changes.sale = {
      id: sale.id,
      name: sale.name,
      percent: sale.percent,
      discountPrice: own.discountPrice,
      variants: variants.flatMap(({ id }) => (own.variant(id) === null ? [] : [{ id, discountPrice: own.variant(id) }]))
    };
  }

  return Object.keys(changes).length ? changes : null;
};

/** The price after it goes so many percent up or down. Large round prices stay round. */
export const movedPrice = (price: number, percent: number) => {
  const cents = Math.round((Math.round(price * 100) * (100 + percent)) / 100);
  return Number.isInteger(price) && price >= 100 ? Math.round(cents / 100) : cents / 100;
};

/** What has to be saved so that all prices of this product go up or down. The prices of a running sale follow. */
export const movedPriceChanges = (product: PricedProduct, percent: number): Record<string, unknown> => {
  const move = (price: Price) => (price === null || price === undefined ? null : movedPrice(price, percent));
  const variants = (product.variants ?? []).map((variant) => ({ ...variant, price: move(variant.price), discountPrice: product.sale ? variant.discountPrice : move(variant.discountPrice) }));
  const sale = product.sale && { ...product.sale, discountPrice: move(product.sale.discountPrice), variants: (product.sale.variants ?? []).map((variant) => ({ ...variant, discountPrice: move(variant.discountPrice) })) };
  const moved: PricedProduct = { ...product, price: movedPrice(product.price, percent), discountPrice: sale ? product.discountPrice : move(product.discountPrice), variants, sale };

  const changes: Record<string, unknown> = { price: moved.price };
  variants.forEach(({ price }, index) => {
    if (price !== null) changes[`variants.${index}.price`] = price;
  });
  if (sale) return { ...changes, sale, ...salePriceChanges(moved, { id: String(sale.id), name: sale.name, percent: sale.percent, endDate: product.saleEndsAt ?? null }) };

  changes.discountPrice = moved.discountPrice;
  variants.forEach(({ discountPrice }, index) => {
    if (discountPrice !== null && discountPrice !== undefined) changes[`variants.${index}.discountPrice`] = discountPrice;
  });
  return changes;
};

/** What a shopper pays now for a product, or for one size of it. */
export const currentPrice = (product: Pick<PricedProduct, "price" | "discountPrice">, variant?: { price?: Price; discountPrice?: Price } | null): number =>
  variant?.price !== null && variant?.price !== undefined ? variant.discountPrice ?? variant.price : product.discountPrice ?? product.price;
