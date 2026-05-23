"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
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
  in_stock: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  low_stock: "bg-amber-50 text-amber-700 ring-amber-200",
  out_of_stock: "bg-red-50 text-red-700 ring-red-200",
  discontinued: "bg-slate-100 text-slate-700 ring-slate-200"
};

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const productName = (product: string | InventoryProduct) => (typeof product === "string" ? product : product.name || product.slug || product._id);
const availableQuantity = (quantity: number, reserved: number, available?: number) => available ?? Math.max(quantity - reserved, 0);

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryListResponse["inventory"]>([]);
  const [summary, setSummary] = useState<InventoryListResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [stockStatus, setStockStatus] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState("");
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
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load inventory");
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
    setMessage("");
    setError("");
    try {
      await apiFetch<InventoryDetailResponse>("/api/inventory", {
        method: "POST",
        body: JSON.stringify({
          product: createForm.product,
          sku: createForm.sku,
          quantity: Number(createForm.quantity),
          reservedQuantity: Number(createForm.reservedQuantity),
          lowStockThreshold: Number(createForm.lowStockThreshold),
          warehouseLocation: createForm.warehouseLocation,
          supplierName: createForm.supplierName,
          supplierContact: createForm.supplierContact,
          costPrice: Number(createForm.costPrice)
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
      setMessage("Inventory record created.");
      await loadInventory();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create inventory");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Inventory</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Inventory Management</h1>
              <p className="mt-1 text-sm text-slate-500">Track stock, reserved quantity, low stock, warehouse and supplier details.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Records" value={String(summary?.total ?? 0)} />
            <SummaryCard label="Available units" value={String(summary?.totalAvailable ?? 0)} />
            <SummaryCard label="Low stock" value={String(summary?.lowStock ?? 0)} />
            <SummaryCard label="Out of stock" value={String(summary?.outOfStock ?? 0)} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-slate-950">Create inventory record</h2>
              <p className="text-sm text-slate-500">Search and select a product, then create its stock record.</p>
            </div>
            <form className="mt-5 space-y-5" onSubmit={createInventory}>
              <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                <div>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Find product</span>
                    <input
                      value={productSearch}
                      onChange={(event) => {
                        setProductSearch(event.target.value);
                        setSelectedProduct(null);
                        updateCreateField("product", "");
                      }}
                      placeholder="Search by product name, SKU, slug, or tag"
                      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                    />
                  </label>
                  <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-slate-200">
                    {isLoadingProducts ? (
                      <div className="p-4 text-sm text-slate-500">Searching products...</div>
                    ) : products.length ? (
                      products.map((product) => (
                        <button
                          key={product._id}
                          type="button"
                          onClick={() => selectProduct(product)}
                          className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm last:border-b-0 hover:bg-slate-50 ${
                            createForm.product === product._id ? "bg-slate-50" : ""
                          }`}
                        >
                          <span>
                            <span className="block font-semibold text-slate-950">{product.name}</span>
                            <span className="mt-1 block text-slate-500">{product.sku || "No SKU"} | Product stock {product.stock ?? 0}</span>
                          </span>
                          <span className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600">Select</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-4 text-sm text-slate-500">No products found. Create a product first, then return here.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-500">Selected product</p>
                  {selectedProduct ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-lg font-semibold text-slate-950">{selectedProduct.name}</p>
                      <p className="text-sm text-slate-500">SKU: {selectedProduct.sku || "No SKU"}</p>
                      <p className="text-sm text-slate-500">Current product stock: {selectedProduct.stock ?? 0}</p>
                      <p className="break-all text-xs text-slate-400">{selectedProduct._id}</p>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-slate-500">Choose a product from the search results to prepare an inventory record.</p>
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
                className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isCreating ? "Creating..." : "Create record"}
              </button>
            </form>
          </section>

          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px_170px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search SKU, warehouse, supplier"
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              />
              <select
                value={stockStatus}
                onChange={(event) => {
                  setStockStatus(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All activity</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-4 py-3 font-semibold">Reserved</th>
                    <th className="px-4 py-3 font-semibold">Available</th>
                    <th className="px-4 py-3 font-semibold">Cost</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        Loading inventory...
                      </td>
                    </tr>
                  ) : inventory.length ? (
                    inventory.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{productName(item.product)}</p>
                          <p className="mt-1 text-slate-500">{item.sku || "No SKU"} | {item.warehouseLocation || "No warehouse"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${statusStyles[item.stockStatus]}`}>
                            {formatLabel(item.stockStatus)}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-950">{item.quantity}</td>
                        <td className="px-4 py-4 font-medium text-slate-700">{item.reservedQuantity}</td>
                        <td className="px-4 py-4 font-medium text-slate-700">{availableQuantity(item.quantity, item.reservedQuantity, item.availableQuantity)}</td>
                        <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(item.costPrice)}</td>
                        <td className="px-4 py-4">
                          <Link href={`/inventory/${item._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        No inventory records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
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

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}
