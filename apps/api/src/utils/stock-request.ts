type Variant = { id: string; stock: number; enabled?: boolean | null; optionValues?: Array<{ valueLabel: string }> | null };
export type StockedProduct = {
  _id: unknown;
  name: string;
  slug: string;
  images?: string[] | null;
  isActive?: boolean | null;
  stock: number;
  sizes?: string[] | null;
  colors?: string[] | null;
  options?: Array<{ choices?: Array<{ label: string }> | null }> | null;
  variants?: Variant[] | null;
};

const soldVariants = (product: StockedProduct) => (product.variants ?? []).filter((variant) => variant.enabled !== false);

/** How many pieces can be bought. The same rule the product page uses: with variants, only their own stock counts. */
export const piecesFor = (product: StockedProduct, variantId = "") => {
  const variants = soldVariants(product);
  if (variantId) return Math.max(0, variants.find((variant) => variant.id === variantId)?.stock ?? 0);
  if (variants.length) return variants.reduce((sum, variant) => sum + Math.max(0, variant.stock), 0);
  return Math.max(0, product.stock);
};

/** "M, Black". The shopper's own text is never stored: only names this product really has. Null when one is unknown. */
export const describeChoice = (product: StockedProduct, variantId: string, choices: string[]) => {
  if (variantId) {
    const variant = soldVariants(product).find((item) => item.id === variantId);
    return variant ? (variant.optionValues ?? []).map((value) => value.valueLabel).join(", ") : null;
  }
  const known = new Set([...(product.sizes ?? []), ...(product.colors ?? []), ...(product.options ?? []).flatMap((option) => (option.choices ?? []).map((choice) => choice.label))].map((label) => label.trim()));
  return choices.every((choice) => known.has(choice)) ? choices.join(", ") : null;
};

export const phoneKey = (phone: string) => phone.replace(/\D/g, "").slice(-10);

type Row = { _id: unknown; product: unknown; productName: string; variantId: string; choice: string; name: string; phone: string; createdAt: Date; toldAt?: Date | null };

/** One group for each thing people wait for. What can be bought again comes first, then what most people want. */
export const groupStockRequests = (rows: Row[], products: StockedProduct[]) => {
  const byId = new Map(products.map((product) => [String(product._id), product]));
  const groups = new Map<string, { key: string; productId: string; productName: string; slug: string; image: string; choice: string; pieces: number; state: "ready" | "soldOut" | "hidden" | "deleted"; people: Array<{ id: string; name: string; phone: string; askedAt: Date; toldAt: Date | null }> }>();

  for (const row of rows) {
    const key = [String(row.product), row.variantId, row.choice].join("|");
    let group = groups.get(key);
    if (!group) {
      const product = byId.get(String(row.product));
      const pieces = product ? piecesFor(product, row.variantId) : 0;
      group = {
        key,
        productId: product ? String(row.product) : "",
        productName: product?.name ?? row.productName,
        slug: product?.slug ?? "",
        image: product?.images?.[0] ?? "",
        choice: row.choice,
        pieces,
        state: !product ? "deleted" : pieces === 0 ? "soldOut" : product.isActive === false ? "hidden" : "ready",
        people: []
      };
      groups.set(key, group);
    }
    group.people.push({ id: String(row._id), name: row.name, phone: row.phone, askedAt: row.createdAt, toldAt: row.toldAt ?? null });
  }

  return [...groups.values()].sort((a, b) => Number(b.state === "ready") - Number(a.state === "ready") || b.people.length - a.people.length);
};
