"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../components/listParts";
import { getStoredUser } from "../lib/auth";
import { refreshData, useData } from "../lib/useData";
import { StockProduct } from "./StockProduct";
import { waitingText } from "./stockNumber";
import type { Shelf, Show } from "./types";

const nothing: Record<Show, string> = { all: "You have no products yet.", low: "Nothing is running low. Well done!", out: "Nothing is sold out. Well done!" };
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
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<Shelf>(`/api/inventory/shelf?${new URLSearchParams({ show, search, page: String(page) })}`);

  const open = (next: Show) => {
    setShow(next);
    setPage(1);
    window.history.replaceState(null, "", next === "all" ? "/inventory" : `/inventory?show=${next}`);
  };
  const reload = useCallback(() => void mutate(), [mutate]);

  /** Keeps the list as it is and only writes the new number, so nothing jumps while somebody counts. */
  const keep = (productId: string, variantId: string, stock: number, waiting: number) => {
    void mutate((current) => (current ? { ...current, products: current.products.map((product) => (product._id === productId ? { ...product, lines: product.lines.map((line) => (line.variantId === variantId ? { ...line, stock } : line)) } : product)) } : current), { revalidate: false });
    void refreshData("/api/analytics/products?lowStockThreshold=5");
    if (waiting) toast.success(waitingText(waiting));
  };

  return (
    <ListPage>
      <PageHead title="Stock">{mayChange ? "How many pieces you have. Change a number and it is saved. Ten more arrived? Type +10." : "How many pieces there are."} Orders take their pieces away by themselves.</PageHead>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs<Show> label="Which products" value={show} onChange={open} tabs={[["all", "All", data?.counts.all], ["low", "Running low", data?.counts.low], ["out", "Sold out", data?.counts.out]]} />
        <div className="flex lg:w-96">
          <SearchBox label="Find a product" placeholder={say("Name, code, size or colour")} onSearch={(next) => { setSearch(next); setPage(1); }} />
        </div>
      </div>

      <ListState error={error} problem="The stock could not load. Please try again." onRetry={reload} isLoading={!data} isChanging={isLoading} isEmpty={!data?.products.length} empty={
        <>
          <p>{search ? `Nothing found for “${search}”.` : nothing[show]}</p>
          {!search && show === "all" && mayChange ? <Link href="/products/new" className={`mt-5 ${primaryButton}`}>Add a product</Link> : null}
        </>
      }>
        {data ? (
          // A new list starts from zero: what was open in the last one is closed.
          <ul key={`${data.show} ${data.search} ${data.pagination.page}`} className={listFrame}>
            {data.products.map((product) => <StockProduct key={product._id} product={product} show={data.show} lowFrom={data.lowStockFrom} mayChange={mayChange} onSaved={(variantId, stock, waiting) => keep(product._id, variantId, stock, waiting)} onProblem={reload} />)}
          </ul>
        ) : null}
      </ListState>

      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}
