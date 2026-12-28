"use client";

import { Check, Plus, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import useSWR from "swr";
import { apiFetch } from "../lib/api";
import { getToken } from "../lib/auth";
import type { Product, ProductListResponse } from "../products/types";

export type PickedProduct = Pick<Product, "_id" | "name" | "images" | "isActive"> & { /** The price of its cheapest size, for places that count money. */ lowest?: number };

export function ProductPhoto({ product, className = "h-14 w-11" }: { product: PickedProduct; className?: string }) {
  const photo = product.images[0];
  // eslint-disable-next-line @next/next/no-img-element
  return photo ? <img src={photo} alt="" loading="lazy" className={`shrink-0 rounded-lg object-cover ${className}`} /> : <span className={`shrink-0 rounded-lg bg-zinc-800 ${className}`} />;
}

/** Finds a product by its name. It looks through the whole shop, not only through the newest ones. */
export function ProductPicker({ label, chosenIds, onPick }: { label: string; chosenIds: string[]; onPick: (product: Product) => void }) {
  const [words, setWords] = useState("");
  const search = useDeferredValue(words.trim());
  // The token is part of the key: another store has other products.
  const list = useSWR(
    [`/api/products?page=1&limit=12&isActive=true${search ? `&search=${encodeURIComponent(search)}` : ""}`, getToken()],
    ([path]) => apiFetch<ProductListResponse>(path).then((response) => response.data?.items ?? []),
    { keepPreviousData: true, dedupingInterval: 5000 }
  );

  return (
    <div role="group" aria-label={label} className="overflow-hidden rounded-2xl border border-zinc-800 @container">
      <label className="flex h-12 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 focus-within:ring-2 focus-within:ring-inset focus-within:ring-emerald-500">
        <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400" />
        <span className="sr-only">Search products</span>
        <input
          type="search"
          value={words}
          placeholder="Search products by name"
          onChange={(event) => setWords(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault(); // Enter would save the whole form.
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-strong outline-none placeholder:text-zinc-500 sm:text-sm"
        />
      </label>
      {list.error && !list.data ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-red-300">
          The products could not load.
          <button type="button" onClick={() => void list.mutate()} className="min-h-11 rounded-xl border border-zinc-700 px-4 font-semibold text-zinc-200 hover:bg-zinc-900">Try again</button>
        </div>
      ) : !list.data ? (
        <p role="status" className="p-4 text-sm text-zinc-400">Loading your products…</p>
      ) : list.data.length ? (
        <ul className="grid max-h-80 overflow-y-auto @lg:grid-cols-2">
          {list.data.map((product) => {
            const isChosen = chosenIds.includes(product._id);
            return (
              <li key={product._id}>
                <button type="button" disabled={isChosen} onClick={() => onPick(product)} className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 disabled:opacity-60">
                  <ProductPhoto product={product} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words text-sm font-semibold text-strong">{product.name}</span>
                    {product.stock > 0 ? null : <span className="text-sm text-amber-300">Sold out</span>}
                  </span>
                  {isChosen ? <Check aria-label="Chosen" className="h-5 w-5 shrink-0 text-emerald-400" /> : <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="p-4 text-sm leading-6 text-zinc-400">{search ? `No product is called “${search}”.` : "Your store has no products yet. Add one first."}</p>
      )}
    </div>
  );
}
