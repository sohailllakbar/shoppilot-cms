import { useEffect, useState } from "react";
import { fetchStorefrontApi, getStorefrontStorageItem, setStorefrontStorageItem, type Product } from "../lib/storefront";
import { ProductCard } from "./ProductCard";

const storageKey = "shoppilot_recently_viewed";
const maxShown = 4;

const readSlugs = (): string[] => {
  try {
    const value: unknown = JSON.parse(getStorefrontStorageItem(storageKey) || "[]");
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : [];
  } catch {
    return [];
  }
};

/**
 * Remembers the products this browser looked at and shows the earlier ones.
 * Only slugs are stored, so price and stock are always read fresh.
 */
export function RecentlyViewed({ currentSlug, currency }: { currentSlug: string; currency: string }) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let cancelled = false;
    const earlier = readSlugs().filter((slug) => slug !== currentSlug);
    try {
      setStorefrontStorageItem(storageKey, JSON.stringify([currentSlug, ...earlier].slice(0, maxShown * 2)));
    } catch {
      // Storage can be full or blocked; the section simply stays empty then.
    }
    setProducts([]);

    void Promise.all(
      earlier.slice(0, maxShown).map(async (slug) => {
        const query = new URLSearchParams({ page: "1", limit: "12", isActive: "true", search: slug });
        const data = await fetchStorefrontApi<{ items: Product[] }>(`/api/products?${query.toString()}`, { items: [] });
        return data.items.find((item) => item.slug === slug);
      })
    )
      .then((found) => {
        if (!cancelled) setProducts(found.filter((product): product is Product => Boolean(product)));
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [currentSlug]);

  if (!products.length) return null;

  return (
    <section aria-labelledby="recently-viewed-title" className="border-t border-[#eee5d8] bg-white">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <h2 id="recently-viewed-title" className="text-2xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-3xl">Recently viewed</h2>
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} currency={currency} presentation="editorial" showQuickAdd={false} showSwatches={false} showDescription={false} showStock={false} showCategory={false} />
          ))}
        </div>
      </div>
    </section>
  );
}
