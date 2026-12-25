/** A product on the photo of "Shop the look", in percent from the left and from the top. */
export type LookPoint = { product: string; x: number; y: number };

const between = (value: unknown, low: number, high: number, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback);

/** How wide the photo is for its height, so that nothing moves while it loads. */
export const readLookRatio = (value: unknown) => between(value, 0.4, 3, 0.8);

/** The marked products that still exist, each once. */
export const readLookPoints = (value: unknown, productIds: readonly string[]): LookPoint[] => {
  const seen = new Set<string>();
  return (Array.isArray(value) ? value : []).flatMap((item: unknown) => {
    const point = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const product = typeof point.product === "string" ? point.product : "";
    if (!productIds.includes(product) || seen.has(product)) return [];
    seen.add(product);
    return [{ product, x: between(point.x, 0, 100, 50), y: between(point.y, 0, 100, 50) }];
  });
};
