"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StorefrontShell } from "../components/StorefrontHeader";
import { notifyWishlistUpdated } from "../components/WishlistActionLink";
import { formatMoney, getCustomerToken, productImage, requestStorefrontApi, type Product } from "../lib/storefront";

type WishlistItem = {
  _id: string;
  product: Product | string;
  createdAt?: string;
};

type WishlistResponse = {
  wishlist: WishlistItem[];
  total: number;
};

export default function WishlistPage() {
  const [token, setToken] = useState("");
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadWishlist = async (authToken: string) => {
    setIsLoading(true);
    setError("");
    try {
      const response = await requestStorefrontApi<WishlistResponse>("/api/wishlist", {}, authToken);
      setItems(response.data?.wishlist ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load wishlist");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const storedToken = getCustomerToken();
    setToken(storedToken);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    void loadWishlist(storedToken);
  }, []);

  const removeItem = async (productId: string) => {
    if (!token) return;
    setIsSaving(productId);
    setMessage("");
    setError("");
    try {
      await requestStorefrontApi(`/api/wishlist/${productId}`, { method: "DELETE" }, token);
      setItems((current) => current.filter((item) => productIdOf(item) !== productId));
      setMessage("Product removed from wishlist.");
      notifyWishlistUpdated();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to remove wishlist item");
    } finally {
      setIsSaving("");
    }
  };

  const clearWishlist = async () => {
    if (!token || !items.length || !window.confirm("Clear all wishlist items?")) return;
    setIsSaving("clear");
    setMessage("");
    setError("");
    try {
      await requestStorefrontApi("/api/wishlist", { method: "DELETE" }, token);
      setItems([]);
      setMessage("Wishlist cleared.");
      notifyWishlistUpdated();
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : "Unable to clear wishlist");
    } finally {
      setIsSaving("");
    }
  };

  if (!token) {
    return (
      <StorefrontShell label="Wishlist">
        <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
            <p className="text-sm font-semibold uppercase text-slate-500">Wishlist</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Sign in required</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Sign in or create a customer account to save products and return to them later.</p>
            <div className="mt-6 grid gap-3 sm:flex sm:justify-center">
              <Link href="/account" className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">Sign in or register</Link>
              <Link href="/products" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Continue shopping</Link>
            </div>
          </div>
        </section>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell label="Wishlist">
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-semibold uppercase text-slate-500">Wishlist</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Saved products</h1>
            <p className="mt-2 text-sm text-slate-500">{items.length} product{items.length === 1 ? "" : "s"} saved for later.</p>
          </div>
          <button type="button" disabled={!items.length || isSaving === "clear"} onClick={() => void clearWishlist()} className="h-10 rounded-lg border border-red-200 px-4 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Clear wishlist</button>
        </div>

        {message ? <Status tone="green" text={message} /> : null}
        {error ? <Status tone="red" text={error} /> : null}

        {isLoading ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">Loading wishlist...</div>
        ) : items.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => {
              const product = productOf(item);
              const productId = productIdOf(item);
              return (
                <article key={item._id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  {product ? (
                    <>
                      <Link href={`/products/${product.slug}`} className="block aspect-square bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={productImage(product)} alt={product.name} className="h-full w-full object-cover" />
                      </Link>
                      <div className="p-4">
                        <h2 className="line-clamp-2 font-semibold text-slate-950">{product.name}</h2>
                        <p className="mt-2 text-sm font-bold text-slate-950">{formatMoney(product.discountPrice ?? product.price)}</p>
                        <div className="mt-4 grid gap-2">
                          <Link href={`/cart?product=${productId}`} className="rounded-lg bg-slate-950 px-3 py-2 text-center text-sm font-bold text-white hover:bg-slate-800">Move to cart</Link>
                          <button type="button" disabled={isSaving === productId} onClick={() => void removeItem(productId)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Remove</button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 text-sm text-slate-500">Saved product is unavailable.</div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <h2 className="text-xl font-semibold text-slate-950">No saved products yet</h2>
            <p className="mt-2 text-sm text-slate-500">Browse the catalog and save products for later.</p>
            <Link href="/products" className="mt-5 inline-flex rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white">Browse products</Link>
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}

const productOf = (item: WishlistItem) => (typeof item.product === "string" ? null : item.product);
const productIdOf = (item: WishlistItem) => (typeof item.product === "string" ? item.product : item.product._id);

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-lg border px-4 py-3 text-sm font-semibold ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
