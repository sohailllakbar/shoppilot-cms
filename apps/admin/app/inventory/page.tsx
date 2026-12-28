"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { RowButton } from "../components/simpleForm";
import { getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { refreshData, useData } from "../lib/useData";
import { StockProduct } from "./StockProduct";
import type { Shelf, Show } from "./types";

const views: Array<[show: Show, label: string, nothing: string]> = [
  ["all", "All", "You have no products yet."],
  ["low", "Running low", "Nothing is running low. Well done!"],
  ["out", "Sold out", "Nothing is sold out. Well done!"]
];
const askedView = (): Show => {
  const asked = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("show");
  return asked === "low" || asked === "out" ? asked : "all";
};

export default function StockPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Stock />
      </AdminLayout>
    </AuthGuard>
  );
}

function Stock() {
  const toast = useAdminToast();
  const mayChange = getStoredUser()?.staffTier !== "viewer";
  const [show, setShow] = useState<Show>(askedView);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const path = `/api/inventory/shelf?${new URLSearchParams({ show, search, page: String(page) })}`;
  const { data, error, isValidating, mutate } = useData<Shelf>(path);

  useEffect(() => {
    const wait = window.setTimeout(() => {
      if (text.trim() === search) return;
      setSearch(text.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(wait);
  }, [search, text]);

  const open = (next: Show) => {
    setShow(next);
    setPage(1);
    window.history.replaceState(null, "", next === "all" ? "/inventory" : `/inventory?show=${next}`);
  };

  const [, , nothing] = views.find(([view]) => view === show)!;
  const reload = useCallback(() => void mutate(), [mutate]);

  /** Keeps the list as it is and only writes the new number, so nothing jumps while somebody counts. */
  const keep = (productId: string, variantId: string, stock: number, waiting: number) => {
    void mutate((current) => (current ? { ...current, products: current.products.map((product) => (product._id === productId ? { ...product, lines: product.lines.map((line) => (line.variantId === variantId ? { ...line, stock } : line)) } : product)) } : current), { revalidate: false });
    void refreshData("/api/analytics/products?lowStockThreshold=5");
    if (waiting) toast.success(waiting === 1 ? "1 customer waits for this. Tell them under Customers, Waiting for stock." : `${waiting} customers wait for this. Tell them under Customers, Waiting for stock.`);
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Stock</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{mayChange ? "How many pieces you have. Change a number and it is saved. Ten more arrived? Type +10." : "How many pieces there are."} Orders take their pieces away by themselves.</p>
      </header>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Which products" className="flex gap-2 overflow-x-auto">
          {views.map(([view, label]) => (
            <button key={view} type="button" aria-pressed={show === view} onClick={() => open(view)} className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${show === view ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white"}`}>
              {label}{data ? <span className={`ml-2 ${show === view ? "" : "text-zinc-500"}`}>{data.counts[view]}</span> : null}
            </button>
          ))}
        </div>
        <label className="relative block lg:w-96">
          <span className="sr-only">Find a product</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
          <input type="search" value={text} placeholder="Name, code, size or colour" onChange={(event) => setText(event.target.value)} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-12 pr-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
        </label>
      </div>

      {error && !data ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-900/60 bg-red-950/40 p-5 text-sm text-red-200">
          {getApiErrorMessage(error, "The stock could not load. Please try again.")}
          <RowButton onClick={reload}>Try again</RowButton>
        </div>
      ) : !data ? (
        <div role="status" aria-label="Loading" className="space-y-3">{[0, 1, 2, 3].map((row) => <div key={row} className="h-28 animate-pulse rounded-3xl bg-zinc-900" />)}</div>
      ) : data.products.length ? (
        // A new list starts from zero: what was open in the last one is closed.
        <ul key={`${data.show} ${data.search} ${data.pagination.page}`} aria-busy={isValidating} className="divide-y divide-zinc-800 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
          {data.products.map((product) => <StockProduct key={product._id} product={product} show={data.show} lowFrom={data.lowStockFrom} mayChange={mayChange} onSaved={(variantId, stock, waiting) => keep(product._id, variantId, stock, waiting)} onProblem={reload} />)}
        </ul>
      ) : (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-14 text-center">
          <p className="text-base leading-7 text-zinc-300">{search ? `Nothing found for “${search}”.` : nothing}</p>
          {!search && show === "all" && mayChange ? <Link href="/products/new" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">Add a product</Link> : null}
        </div>
      )}

      {data && data.pagination.totalPages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          <RowButton disabled={page <= 1} onClick={() => setPage(page - 1)}>Back</RowButton>
          <span className="text-sm text-zinc-400">Page {data.pagination.page} of {data.pagination.totalPages}</span>
          <RowButton disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</RowButton>
        </nav>
      ) : null}
    </div>
  );
}
