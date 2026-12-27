"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import type { ProductAnalytics } from "../analytics/types";
import { apiFetch } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import type {
  Category,
  CategoryListResponse,
  Product,
  ProductListResponse,
} from "./types";
import { ask } from "../components/AskWindow";
import { deleteProductQuestion } from "./productData";
import { SampleBadge, SampleNotice } from "./SampleNotice";

const categoryName = (category: Product["category"]) => {
  if (!category) return "No category";
  return typeof category === "string" ? category : category.name;
};
export default function ProductsPage() {
  const { formatMoney } = useMoney();
  const toast = useAdminToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState("");
  const [isFeatured, setIsFeatured] = useState("");
  // The dashboard links here with ?stock=sold_out.
  const [stock, setStock] = useState(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("stock") === "sold_out" ? "sold_out" : ""));
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);
  const [catalogSummary, setCatalogSummary] = useState<ProductAnalytics | null>(null);
  const [deletingProductId, setDeletingProductId] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (isActive) params.set("isActive", isActive);
    if (isFeatured) params.set("isFeatured", isFeatured);
    if (stock) params.set("soldOutOnly", "true");
    return params.toString();
  }, [page, search, category, isActive, isFeatured, stock]);

  const loadProducts = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductListResponse>(`/api/products?${query}`);
      setProducts(response.data?.items ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalProducts(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load products");
    } finally {
      setIsLoading(false);
    }
  };

  const loadCatalogSummary = async () => {
    try {
      const response = await apiFetch<ProductAnalytics>("/api/analytics/products?lowStockThreshold=5");
      setCatalogSummary(response.data ?? null);
    } catch {
      setCatalogSummary(null);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100");
      setCategories(response.data?.items ?? []);
    } catch {
      setCategories([]);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, [query]);

  useEffect(() => {
    void loadCategories();
    void loadCatalogSummary();
  }, []);

  const deleteProduct = async (product: Product) => {
    if (!(await ask(deleteProductQuestion(product.name)))) return;

    setDeletingProductId(product._id);
    setError("");

    try {
      await apiFetch(`/api/products/${product._id}`, { method: "DELETE" });

      if (products.length === 1 && page > 1) {
        setPage((currentPage) => Math.max(1, currentPage - 1));
      } else {
        await loadProducts();
      }
      await loadCatalogSummary();
      toast.success(`Product "${product.name}" deleted successfully.`);
    } catch (deleteError) {
      const deleteMessage =
        deleteError instanceof Error ? deleteError.message : "Unable to delete product";
      toast.error(deleteMessage);
    } finally {
      setDeletingProductId("");
    }
  };

  const visibleProducts = products.length;
  const activeProducts = catalogSummary?.activeProducts ?? products.filter((product) => product.isActive).length;
  const featuredProducts = catalogSummary?.featuredProducts ?? products.filter((product) => product.isFeatured).length;
  const lowStockProducts = catalogSummary?.lowStockProducts ?? products.filter((product) => product.stock > 0 && product.stock <= 5).length;
  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          {/* Header */}
          <section className="relative flex flex-col gap-6 overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 p-5 shadow-2xl sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="min-w-0">
              <h1 className="font-admin-heading text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">Products</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Everything you sell: photos, prices, sizes and stock.</p>
            </div>
            <div className="relative grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
              <Link
                href="/products/attributes"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Product Attributes
              </Link>
              <Link
                href="/products/spreadsheet"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Import or export
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Back to Dashboard
              </Link>
            </div>
          </section>

          {catalogSummary?.sampleProducts ? (
            <SampleNotice
              samples={catalogSummary.sampleProducts}
              own={catalogSummary.totalProducts - catalogSummary.sampleProducts}
              onGone={() => {
                setPage(1);
                void loadProducts();
                void loadCatalogSummary();
              }}
            />
          ) : null}

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total products" value={String(totalProducts)} />
            <SummaryCard label="Active catalog" value={String(activeProducts)} />
            <SummaryCard label="Featured catalog" value={String(featuredProducts)} />
            <SummaryCard label="Low stock" value={String(lowStockProducts)} />
          </section>

          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}

          {/* ==================== BEAUTIFUL FULL-GRID PRODUCT TABLE ==================== */}
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                  All Products
                </h2>
                <p className="mt-1 text-sm text-zinc-400">Complete catalog management</p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto">
                <Link
                  href="/products/new"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  + Add New Product
                </Link>
                <Link
                  href="/products/attributes"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Attributes
                </Link>
              </div>
            </div>

            {/* Filters */}
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(200px,1fr)_190px_150px_160px_150px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, SKU, slug or tag..."
                className="min-h-12 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
                className="min-h-12 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Categories</option>
                {categories.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <select
                value={isActive}
                onChange={(event) => {
                  setIsActive(event.target.value);
                  setPage(1);
                }}
                className="min-h-12 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Status</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
              <select
                value={isFeatured}
                onChange={(event) => {
                  setIsFeatured(event.target.value);
                  setPage(1);
                }}
                className="min-h-12 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Featured</option>
                <option value="true">Featured Only</option>
                <option value="false">Not Featured</option>
              </select>
              <select
                aria-label="Stock"
                value={stock}
                onChange={(event) => {
                  setStock(event.target.value);
                  setPage(1);
                }}
                className="min-h-12 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Stock</option>
                <option value="sold_out">Sold Out</option>
              </select>
            </div>

            {/* Mobile product cards */}
            <div className="space-y-3 p-3 sm:p-4 lg:hidden">
              {isLoading ? (
                <div className="rounded-2xl border border-zinc-800 p-8 text-center text-sm text-zinc-400">
                  Loading products...
                </div>
              ) : null}
              {!isLoading && products.length
                ? products.map((product) => (
                    <article
                      key={product._id}
                      className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-zinc-900/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-admin-heading text-lg font-semibold text-white">
                            {product.name}
                          </h3>
                          {product.isSample ? <SampleBadge /> : null}
                          <p className="mt-1 truncate font-admin-mono text-xs text-zinc-500">
                            {product.sku}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${product.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                            Category
                          </p>
                          <p className="mt-1 truncate text-sm font-semibold text-zinc-200">
                            {categoryName(product.category)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                            Stock
                          </p>
                          <p className="mt-1 text-sm font-semibold text-emerald-300">
                            {product.stock}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                            Price
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-white">
                              {formatMoney(product.discountPrice ?? product.price)}
                            </p>
                            {product.discountPrice ? (
                              <p className="text-xs text-zinc-500 line-through">
                                {formatMoney(product.price)}
                              </p>
                            ) : null}
                            {product.isFeatured ? (
                              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                                Featured
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <Link
                          href={`/products/${product._id}`}
                          className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                        >
                          Edit product
                        </Link>
                        <button
                          type="button"
                          disabled={deletingProductId === product._id}
                          onClick={() => void deleteProduct(product)}
                          className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingProductId === product._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </article>
                  ))
                : null}
              {!isLoading && !products.length ? (
                <div className="rounded-2xl border border-dashed border-zinc-700 p-8 text-center text-sm text-zinc-400">
                  No products found
                </div>
              ) : null}
            </div>

            {/* Full Grid Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-[980px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">
                      Product
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Category
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Price
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Stock
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Status
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 text-center">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        Loading products...
                      </td>
                    </tr>
                  ) : products.length > 0 ? (
                    products.map((product) => (
                      <tr
                        key={product._id}
                        className="group text-sm transition-all duration-200 hover:bg-zinc-900/70"
                      >
                        <td className="border-r border-zinc-800 px-5 py-5 text-left">
                          <div
                            className="max-w-[320px] truncate font-semibold text-white"
                            title={product.name}
                          >
                            {product.name}
                          </div>
                          <div className="mt-1 font-mono text-xs text-zinc-500">{product.sku} {product.isSample ? <SampleBadge /> : null}</div>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-zinc-300">
                          {categoryName(product.category)}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="font-semibold text-white">
                            {formatMoney(product.discountPrice ?? product.price)}
                          </div>
                          {product.discountPrice && (
                            <div className="text-xs text-zinc-500 line-through">
                              {formatMoney(product.price)}
                            </div>
                          )}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 font-semibold text-emerald-400">
                          {product.stock}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="flex flex-wrap justify-center gap-2">
                            <span
                              className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${
                                product.isActive
                                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                                  : "border-red-500/50 bg-red-500/10 text-red-400"
                              }`}
                            >
                              {product.isActive ? "ACTIVE" : "INACTIVE"}
                            </span>
                            {product.isFeatured && (
                              <span className="inline-flex border border-blue-500/50 bg-blue-500/10 px-3 py-2 text-[11px] font-semibold text-blue-400">
                                FEATURED
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-5">
                          <div className="flex flex-wrap justify-center gap-2">
                            <Link
                              href={`/products/${product._id}`}
                              className="inline-flex h-10 items-center border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              disabled={deletingProductId === product._id}
                              onClick={() => void deleteProduct(product)}
                              className="inline-flex h-10 items-center border border-red-500/50 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:border-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {deletingProductId === product._id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        No products found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {visibleProducts} of {totalProducts} products
              </p>
              <div className="grid grid-cols-2 gap-3 sm:flex">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-11 rounded-2xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="min-h-11 rounded-2xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>

        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK THEME COMPONENTS ==================== */

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-emerald-500/30 hover:bg-zinc-900 sm:p-5">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 text-3xl font-semibold tracking-tight text-white">
        {value}
      </p>
    </article>
  );
}
