"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { InventoryDetailResponse, InventoryListResponse, InventoryProduct, StockStatus } from "./types";

type ProductListItem = {
  _id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  images?: string[];
};

type ProductListResponse = {
  items: ProductListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const stockStatusOptions: StockStatus[] = ["in_stock", "low_stock", "out_of_stock", "discontinued"];

const statusStyles: Record<string, string> = {
  in_stock: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  low_stock: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  out_of_stock: "border-red-500/50 bg-red-500/10 text-red-400",
  discontinued: "border-zinc-600 bg-zinc-800 text-zinc-300"
};

const fallbackBadgeStyle = "border-zinc-600 bg-zinc-800 text-zinc-300";
const formatMoney = (value?: number | null) => `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;
const productName = (product: string | InventoryProduct | null | undefined) => {
  if (!product) return "Linked product missing";
  return typeof product === "string" ? product : product.name || product.slug || product._id || "Linked product missing";
};
const isMissingProduct = (product: string | InventoryProduct | null | undefined) => product === null || product === undefined;
const safeNumber = (value?: number | null) => (Number.isFinite(value ?? 0) ? value ?? 0 : 0);
const availableQuantity = (quantity?: number | null, reserved?: number | null, available?: number | null) => safeNumber(available) || Math.max(safeNumber(quantity) - safeNumber(reserved), 0);
const readNumber = (value: string, label: string, { integer = false, allowZero = true } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || (!allowZero && number <= 0) || (integer && !Number.isInteger(number))) {
    throw new Error(`${label} must be ${allowZero ? "zero or more" : "greater than zero"}.`);
  }
  return number;
};

export default function InventoryPage() {
  const toast = useAdminToast();
  const [inventory, setInventory] = useState<InventoryListResponse["inventory"]>([]);
  const [summary, setSummary] = useState<InventoryListResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [stockStatus, setStockStatus] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductListItem | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [createForm, setCreateForm] = useState({
    product: "",
    sku: "",
    quantity: "0",
    reservedQuantity: "0",
    lowStockThreshold: "5",
    warehouseLocation: "",
    supplierName: "",
    supplierContact: "",
    costPrice: "0"
  });

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (stockStatus) params.set("stockStatus", stockStatus);
    if (isActive) params.set("isActive", isActive);
    return params.toString();
  }, [page, search, stockStatus, isActive]);

  const loadInventory = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<InventoryListResponse>(`/api/inventory?${query}`);
      setInventory(response.data?.inventory ?? []);
      setSummary(response.data?.summary ?? null);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalRecords(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      const loadMessage = loadError instanceof Error ? loadError.message : "Unable to load inventory";
      setError(loadMessage);
      toast.error(loadMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadInventory();
  }, [query]);

  const loadProducts = async (searchTerm = productSearch) => {
    setIsLoadingProducts(true);
    try {
      const params = new URLSearchParams({ page: "1", limit: "8" });
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      const response = await apiFetch<ProductListResponse>(`/api/products?${params.toString()}`);
      setProducts(response.data?.items ?? []);
    } catch {
      setProducts([]);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadProducts(productSearch);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [productSearch]);

  const updateCreateField = (field: keyof typeof createForm, value: string) => {
    setCreateForm((current) => ({ ...current, [field]: value }));
  };

  const selectProduct = (product: ProductListItem) => {
    setSelectedProduct(product);
    setProductSearch(product.name);
    setCreateForm((current) => ({
      ...current,
      product: product._id,
      sku: current.sku || product.sku,
      quantity: current.quantity === "0" ? String(product.stock ?? 0) : current.quantity
    }));
  };

  const createInventory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setError("");
    try {
      if (!createForm.product) throw new Error("Select a product before creating inventory.");
      const quantity = readNumber(createForm.quantity, "Quantity", { integer: true });
      const reservedQuantity = readNumber(createForm.reservedQuantity, "Reserved quantity", { integer: true });
      if (reservedQuantity > quantity) throw new Error("Reserved quantity cannot be greater than quantity.");

      await apiFetch<InventoryDetailResponse>("/api/inventory", {
        method: "POST",
        body: JSON.stringify({
          product: createForm.product,
          sku: createForm.sku,
          quantity,
          reservedQuantity,
          lowStockThreshold: readNumber(createForm.lowStockThreshold, "Low threshold", { integer: true }),
          warehouseLocation: createForm.warehouseLocation,
          supplierName: createForm.supplierName,
          supplierContact: createForm.supplierContact,
          costPrice: readNumber(createForm.costPrice, "Cost price")
        })
      });
      setCreateForm({
        product: "",
        sku: "",
        quantity: "0",
        reservedQuantity: "0",
        lowStockThreshold: "5",
        warehouseLocation: "",
        supplierName: "",
        supplierContact: "",
        costPrice: "0"
      });
      setSelectedProduct(null);
      setProductSearch("");
      toast.success("Inventory record created.");
      await loadInventory();
    } catch (createError) {
      const createMessage = createError instanceof Error ? createError.message : "Unable to create inventory";
      setError(createMessage);
      toast.error(createMessage);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Inventory</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Inventory Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Track stock, reserved quantity, low stock, warehouse and supplier details.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Records" value={String(summary?.total ?? 0)} />
            <SummaryCard label="Available units" value={String(summary?.totalAvailable ?? 0)} />
            <SummaryCard label="Low stock" value={String(summary?.lowStock ?? 0)} />
            <SummaryCard label="Out of stock" value={String(summary?.outOfStock ?? 0)} />
            <SummaryCard label="Product links needing cleanup" value={String(summary?.missingProducts ?? 0)} tone={(summary?.missingProducts ?? 0) > 0 ? "warning" : "default"} />
          </section>

          {(summary?.missingProducts ?? 0) > 0 ? (
            <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
              <p className="font-semibold text-amber-200">Inventory cleanup needed</p>
              <p className="mt-1 text-amber-100/80">
                {summary?.missingProducts} inventory record{summary?.missingProducts === 1 ? "" : "s"} point to products that no longer exist. Review those rows before launch so stock reports stay accurate.
              </p>
            </section>
          ) : null}

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6">
            <div className="flex flex-col gap-1">
              <h2 className="font-admin-heading text-2xl font-semibold text-white">Create inventory record</h2>
              <p className="text-sm text-zinc-400">Search and select a product, then create its stock record.</p>
            </div>
            <form className="mt-5 space-y-5" onSubmit={createInventory}>
              <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                <div>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">Find product</span>
                    <input
                      value={productSearch}
                      onChange={(event) => {
                        setProductSearch(event.target.value);
                        setSelectedProduct(null);
                        updateCreateField("product", "");
                      }}
                      placeholder="Search by product name, SKU, slug, or tag"
                      className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </label>
                  <div className="mt-3 max-h-64 overflow-y-auto rounded-2xl border border-zinc-800">
                    {isLoadingProducts ? (
                      <div className="p-4 text-sm text-zinc-400">Searching products...</div>
                    ) : products.length ? (
                      products.map((product) => (
                        <button
                          key={product._id}
                          type="button"
                          onClick={() => selectProduct(product)}
                          className={`flex w-full items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 text-left text-sm last:border-b-0 hover:bg-zinc-900 ${
                            createForm.product === product._id ? "bg-zinc-900" : ""
                          }`}
                        >
                          <span>
                            <span className="block font-semibold text-white">{product.name}</span>
                            <span className="mt-1 block text-zinc-500">{product.sku || "No SKU"} | Product stock {product.stock ?? 0}</span>
                          </span>
                          <span className="rounded-full border border-zinc-700 px-2 py-1 text-xs font-semibold text-zinc-300">Select</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-4 text-sm text-zinc-400">No products found. Create a product first, then return here.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Selected product</p>
                  {selectedProduct ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-lg font-semibold text-white">{selectedProduct.name}</p>
                      <p className="text-sm text-zinc-400">SKU: {selectedProduct.sku || "No SKU"}</p>
                      <p className="text-sm text-zinc-400">Current product stock: {selectedProduct.stock ?? 0}</p>
                      <p className="break-all text-xs text-zinc-500">{selectedProduct._id}</p>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-zinc-400">Choose a product from the search results to prepare an inventory record.</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-4">
                <Input label="SKU" value={createForm.sku} onChange={(value) => updateCreateField("sku", value)} />
                <Input label="Quantity" value={createForm.quantity} onChange={(value) => updateCreateField("quantity", value)} type="number" />
                <Input label="Reserved" value={createForm.reservedQuantity} onChange={(value) => updateCreateField("reservedQuantity", value)} type="number" />
                <Input label="Low threshold" value={createForm.lowStockThreshold} onChange={(value) => updateCreateField("lowStockThreshold", value)} type="number" />
                <Input label="Warehouse" value={createForm.warehouseLocation} onChange={(value) => updateCreateField("warehouseLocation", value)} />
                <Input label="Supplier" value={createForm.supplierName} onChange={(value) => updateCreateField("supplierName", value)} />
                <Input label="Cost price" value={createForm.costPrice} onChange={(value) => updateCreateField("costPrice", value)} type="number" />
                <Input label="Supplier contact" value={createForm.supplierContact} onChange={(value) => updateCreateField("supplierContact", value)} />
              </div>
              <button
                type="submit"
                disabled={isCreating || !createForm.product}
                className="h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
              >
                {isCreating ? "Creating..." : "Create record"}
              </button>
            </form>
          </section>

          {error ? <div className="rounded-xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 lg:grid-cols-[minmax(240px,1fr)_190px_170px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search SKU, warehouse, supplier"
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <select
                value={stockStatus}
                onChange={(event) => {
                  setStockStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All stock statuses</option>
                {stockStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
              <select
                value={isActive}
                onChange={(event) => {
                  setIsActive(event.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All activity</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[980px] border-collapse text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                  <tr>
                    <th className="border-r border-zinc-700 px-5 py-4 font-semibold">Product</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold">Quantity</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold">Reserved</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold">Available</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-right font-semibold">Cost</th>
                    <th className="px-5 py-4 text-center font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td className="px-5 py-20 text-center text-zinc-400" colSpan={7}>
                        Loading inventory...
                      </td>
                    </tr>
                  ) : inventory.length ? (
                    inventory.map((item) => (
                      <tr key={item._id} className="transition hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <p className="max-w-[280px] truncate font-semibold text-white" title={productName(item.product)}>{productName(item.product)}</p>
                          <p className="mt-1 max-w-[280px] truncate text-xs text-zinc-500">{item.sku || "No SKU"} | {item.warehouseLocation || "No warehouse"}</p>
                          {isMissingProduct(item.product) ? (
                            <p className="mt-2 inline-flex rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                              Product deleted — review cleanup
                            </p>
                          ) : null}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold capitalize ${badgeClass(item.stockStatus ?? "")}`}>
                            {formatLabel(item.stockStatus ?? "unknown")}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-white">{safeNumber(item.quantity)}</td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-medium text-zinc-300">{safeNumber(item.reservedQuantity)}</td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-medium text-emerald-400">{availableQuantity(item.quantity, item.reservedQuantity, item.availableQuantity)}</td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-right font-medium text-zinc-300">{formatMoney(item.costPrice)}</td>
                        <td className="px-5 py-5 text-center">
                          <Link href={`/inventory/${item._id}`} className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-5 py-20 text-center text-zinc-400" colSpan={7}>
                        No inventory records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Showing {inventory.length} of {totalRecords} records · Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">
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

function SummaryCard({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "warning" }) {
  return (
    <article className={`rounded-2xl border p-5 shadow-xl transition sm:p-6 ${tone === "warning" ? "border-amber-500/30 bg-amber-500/10 hover:border-amber-500/50" : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"}`}>
      <p className={`font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] ${tone === "warning" ? "text-amber-300" : "text-zinc-500"}`}>{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
