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
        <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="overflow-hidden rounded-[2rem] border border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.85),_transparent_38%),white] px-5 py-10 text-center shadow-[0_24px_70px_-42px_rgba(15,23,42,0.45)] sm:px-10 sm:py-14">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Wishlist</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">Sign in required</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">Sign in or create a customer account to save products and return to them later.</p>
            <div className="mt-8 grid gap-3 sm:flex sm:justify-center">
              <Link href="/account" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Sign in or register</Link>
              <Link href="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">Continue shopping</Link>
            </div>
          </div>
        </section>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell label="Wishlist">
      <section className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="flex flex-col gap-6 overflow-hidden rounded-[2rem] border border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.8),_transparent_34%),white] p-5 shadow-[0_24px_70px_-42px_rgba(15,23,42,0.45)] sm:flex-row sm:items-end sm:justify-between sm:p-8 lg:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Wishlist</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">Saved products</h1>
            <p className="mt-4 text-sm leading-6 text-slate-600 sm:text-base">{items.length} product{items.length === 1 ? "" : "s"} saved for later.</p>
          </div>
          <button type="button" disabled={!items.length || isSaving === "clear"} onClick={() => void clearWishlist()} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100 disabled:cursor-not-allowed disabled:opacity-50">Clear wishlist</button>
        </div>

        {message ? <Status tone="green" text={message} /> : null}
        {error ? <Status tone="red" text={error} /> : null}

        {isLoading ? (
          <div className="mt-6 rounded-3xl border border-[#e8dfd2] bg-white p-10 text-center text-sm font-semibold text-slate-500 shadow-[0_18px_50px_-42px_rgba(15,23,42,0.4)] sm:p-14">Loading wishlist...</div>
        ) : items.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => {
              const product = productOf(item);
              const productId = productIdOf(item);
              return (
                <article key={item._id} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#e8dfd2] bg-white shadow-[0_18px_48px_-38px_rgba(15,23,42,0.5)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_55px_-35px_rgba(15,23,42,0.45)]">
                  {product ? (
                    <>
                      <Link href={`/products/${product.slug}`} className="block aspect-[4/5] overflow-hidden bg-[#f3f0eb]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={productImage(product)} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                      </Link>
                      <div className="flex flex-1 flex-col p-5">
                        <h2 className="line-clamp-2 text-base font-semibold leading-6 text-slate-950"><Link href={`/products/${product.slug}`} className="transition hover:text-slate-600 focus-visible:outline-none focus-visible:underline">{product.name}</Link></h2>
                        <p className="mt-3 text-base font-bold text-slate-950">{formatMoney(product.discountPrice ?? product.price)}</p>
                        <div className="mt-auto grid gap-2.5 pt-5">
                          <Link href={`/cart?product=${productId}`} className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-slate-950 px-4 py-2.5 text-center text-sm font-bold text-white shadow-md shadow-slate-950/10 transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Move to cart</Link>
                          <button type="button" disabled={isSaving === productId} onClick={() => void removeItem(productId)} className="min-h-11 rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-700 transition hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100 disabled:cursor-not-allowed disabled:opacity-50">Remove</button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex min-h-64 flex-1 items-center justify-center bg-[#fbfaf8] p-6 text-center text-sm leading-6 text-slate-500">Saved product is unavailable.</div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-dashed border-[#d8cdbf] bg-[#fbfaf8] px-5 py-12 text-center shadow-[0_18px_50px_-45px_rgba(15,23,42,0.35)] sm:px-8 sm:py-16">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">No saved products yet</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600">Browse the catalog and save products for later.</p>
            <Link href="/products" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Browse products</Link>
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}

const productOf = (item: WishlistItem) => (typeof item.product === "string" ? null : item.product);
const productIdOf = (item: WishlistItem) => (typeof item.product === "string" ? item.product : item.product._id);

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
