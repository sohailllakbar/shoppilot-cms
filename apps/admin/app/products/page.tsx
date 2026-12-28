"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ProductAnalytics } from "../analytics/types";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../components/listParts";
import { waitingText } from "../inventory/stockNumber";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import { productColumns, ProductRow } from "./ProductRow";
import { SampleNotice } from "./SampleNotice";
import { SeveralBar } from "./SeveralBar";
import type { CategoryListResponse, Product, ProductDetailResponse, ProductListResponse } from "./types";

type View = "all" | "shown" | "hidden" | "featured" | "reduced";
const filters: Record<View, Record<string, string>> = { all: {}, shown: { isActive: "true" }, hidden: { isActive: "false" }, featured: { isFeatured: "true" }, reduced: { onSale: "true" } };
const nothing: Record<View, string> = {
  all: "You have no products yet. Add your first one: a photo, a name and a price are enough.",
  shown: "No product can be seen in your store. Turn on “In the store” for the ones you want to sell.",
  hidden: "Nothing is hidden. Shoppers can see all your products.",
  featured: "No product is featured yet. Tick your best ones, and choose “Make featured”.",
  reduced: "No product has a lower price now. You can make a sale for many products at once under Sales."
};
const moreLink = "inline-flex min-h-11 items-center font-semibold text-zinc-400 underline underline-offset-4 transition hover:text-white";
const summaryPath = "/api/analytics/products?lowStockThreshold=5";

export default function ProductsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Products />
      </AdminLayout>
    </AuthGuard>
  );
}

function Products() {
  const toast = useAdminToast();
  const mayChange = getStoredUser()?.staffTier !== "viewer";
  const [asked, setAsked] = useState({ view: "all" as View, search: "", category: "", page: 1 });
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const { view, search, category, page } = asked;

  // Newest first, but a search shows the best answer first.
  const path = `/api/products?${new URLSearchParams({ page: String(page), limit: "25", ...filters[view], ...(search ? { search } : { sort: "newest" }), ...(category ? { category } : {}) })}`;
  const { data, error, isValidating, mutate } = useData<ProductListResponse>(path);
  const summary = useData<ProductAnalytics>(summaryPath);
  const categories = useData<CategoryListResponse>("/api/categories?page=1&limit=100").data?.items ?? [];

  const show = (next: Partial<typeof asked>) => {
    setAsked((now) => ({ ...now, page: 1, ...next }));
    setChosen(new Set());
  };
  const reload = () => {
    setChosen(new Set());
    void mutate();
    void summary.mutate();
  };
  /** Changes one row and leaves the rest where it is, so nothing jumps under somebody's finger. */
  const write = (id: string, change: (product: Product) => Product) => void mutate((current) => (current ? { ...current, items: current.items.map((item) => (item._id === id ? change(item) : item)) } : current), { revalidate: false });

  const save = async (product: Product, changes: Partial<Product>) => {
    if ("isActive" in changes) write(product._id, (now) => ({ ...now, ...changes }));
    try {
      const { data: answer } = await apiFetch<ProductDetailResponse>(`/api/products/${product._id}`, { method: "PATCH", body: JSON.stringify(changes) });
      if (answer) write(product._id, (now) => ({ ...now, ...answer.product }));
      void summary.mutate();
      return true;
    } catch (cause) {
      write(product._id, () => product);
      toast.error(getApiErrorMessage(cause, `${product.name} could not be saved. Please try again.`));
      return false;
    }
  };

  const keepStock = (id: string, variantId: string, stock: number, waiting: number) => {
    write(id, (product) => {
      if (!variantId) return { ...product, stock };
      const variants = product.variants?.map((variant) => (variant.id === variantId ? { ...variant, stock } : variant)) ?? [];
      return { ...product, variants, stock: variants.reduce((sum, variant) => sum + (variant.enabled ? variant.stock : 0), 0) };
    });
    if (waiting) toast.success(waitingText(waiting));
  };

  const products = data?.items ?? [];
  const picked = products.filter(({ _id }) => chosen.has(_id));
  const counts = summary.data;

  return (
    <ListPage>
      <PageHead title="Products" action={mayChange ? <Link href="/products/new" className={primaryButton}><Plus aria-hidden="true" className="h-5 w-5" /> Add a product</Link> : undefined}>
        {mayChange ? "Change a price, a number or the switch right here. Tick several to change them together." : "Everything this store sells."}
      </PageHead>

      {counts?.sampleProducts ? <SampleNotice samples={counts.sampleProducts} own={counts.totalProducts - counts.sampleProducts} onGone={() => { show({}); reload(); }} /> : null}

      <div className="space-y-3">
        <Tabs<View> label="Which products" value={view} onChange={(next) => show({ view: next })} tabs={[["all", "All", counts?.totalProducts], ["shown", "In the store", counts?.activeProducts], ["hidden", "Hidden", counts?.inactiveProducts], ["featured", "Featured", counts?.featuredProducts], ["reduced", "Lower price"]]} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBox label="Find a product" placeholder="Name, code or colour" onSearch={(next) => show({ search: next })} />
          <select aria-label="Category" value={category} onChange={(event) => show({ category: event.target.value })} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:w-64">
            <option value="">All categories</option>
            {categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </div>
      </div>

      <ListState error={error} problem="Your products could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!products.length} empty={
        <>
          <p className="mx-auto max-w-lg">{search ? `Nothing found for “${search}”.` : category ? "Nothing here in this category." : nothing[view]}</p>
          {!search && !category && view === "all" && mayChange ? <Link href="/products/new" className={`mt-5 ${primaryButton}`}>Add a product</Link> : null}
        </>
      }>
        <div className={listFrame}>
          <div className={`flex min-h-12 items-center gap-3 px-4 text-sm text-zinc-400 sm:px-5 ${productColumns} lg:!items-center`}>
            {mayChange ? (
              <label className="flex min-h-12 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={picked.length === products.length} ref={(box) => { if (box) box.indeterminate = picked.length > 0 && picked.length < products.length; }} onChange={(event) => setChosen(new Set(event.target.checked ? products.map(({ _id }) => _id) : []))} className="h-5 w-5 accent-emerald-500" />
                {products.length === 1 ? "Choose this one" : `Choose these ${products.length}`}
              </label>
            ) : <span>Product</span>}
            <span className="hidden lg:block">Price</span>
            <span className="hidden lg:block">Pieces</span>
          </div>
          <ul aria-busy={isValidating} className="divide-y divide-zinc-800">
            {products.map((product) => (
              <ProductRow
                key={product._id}
                product={product}
                mayChange={mayChange}
                isChosen={chosen.has(product._id)}
                onChoose={(isChosen) => setChosen((now) => new Set(isChosen ? [...now, product._id] : [...now].filter((id) => id !== product._id)))}
                onSave={(changes) => save(product, changes)}
                onStock={(variantId, stock, waiting) => keepStock(product._id, variantId, stock, waiting)}
                onProblem={() => void mutate()}
              />
            ))}
          </ul>
        </div>
      </ListState>

      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={(next) => show({ page: next })} /> : null}
      <p className="flex flex-wrap gap-x-6 text-sm">
        <Link href="/products/spreadsheet" className={moreLink}>{mayChange ? "Add or change many with a spreadsheet" : "All products as a spreadsheet"}</Link>
        {mayChange ? <Link href="/products/attributes" className={moreLink}>Details you can fill in, such as material</Link> : null}
      </p>
      {picked.length ? <SeveralBar chosen={picked} categories={categories} onDone={reload} onClear={() => setChosen(new Set())} /> : null}
    </ListPage>
  );
}
