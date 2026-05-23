"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Category, CategoryListResponse, Product, ProductDetailResponse, ProductListResponse } from "./types";

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const categoryName = (category: Product["category"]) => (typeof category === "string" ? category : category.name);

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState("");
  const [isFeatured, setIsFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    slug: "",
    category: "",
    price: "0",
    discountPrice: "",
    stock: "0",
    sku: "",
    shortDescription: "",
    description: "",
    images: "",
    sizes: "",
    colors: "",
    tags: "",
    saleLabel: "",
    metaTitle: "",
    metaDescription: "",
    isFeatured: false,
    isActive: true
  });

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (isActive) params.set("isActive", isActive);
    if (isFeatured) params.set("isFeatured", isFeatured);
    return params.toString();
  }, [page, search, category, isActive, isFeatured]);

  const loadProducts = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductListResponse>(`/api/products?${query}`);
      setProducts(response.data?.items ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load products");
    } finally {
      setIsLoading(false);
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
  }, []);

  const updateForm = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      return next;
    });
  };

  const resetForm = () => {
    setForm({
      name: "",
      slug: "",
      category: "",
      price: "0",
      discountPrice: "",
      stock: "0",
      sku: "",
      shortDescription: "",
      description: "",
      images: "",
      sizes: "",
      colors: "",
      tags: "",
      saleLabel: "",
      metaTitle: "",
      metaDescription: "",
      isFeatured: false,
      isActive: true
    });
  };

  const createProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<ProductDetailResponse>("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || slugify(form.name),
          category: form.category,
          price: Number(form.price),
          discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
          stock: Number(form.stock),
          sku: form.sku,
          shortDescription: form.shortDescription,
          description: form.description,
          images: splitList(form.images),
          sizes: splitList(form.sizes),
          colors: splitList(form.colors),
          tags: splitList(form.tags),
          saleLabel: form.saleLabel,
          metaTitle: form.metaTitle,
          metaDescription: form.metaDescription,
          isFeatured: form.isFeatured,
          isActive: form.isActive
        })
      });
      resetForm();
      setMessage("Product created successfully.");
      await loadProducts();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create product");
    } finally {
      setIsCreating(false);
    }
  };

  const totalProducts = products.length;
  const activeProducts = products.filter((product) => product.isActive).length;
  const featuredProducts = products.filter((product) => product.isFeatured).length;
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Products</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Product Management</h1>
              <p className="mt-1 text-sm text-slate-500">Create products, manage catalog data, pricing, SKU, stock, and visibility.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Visible on page" value={String(totalProducts)} />
            <SummaryCard label="Active" value={String(activeProducts)} />
            <SummaryCard label="Featured" value={String(featuredProducts)} />
            <SummaryCard label="Stock on page" value={String(totalStock)} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-slate-950">Create product</h2>
              <p className="text-sm text-slate-500">Add the core product first. Inventory can then create stock records from this product.</p>
            </div>
            <form className="mt-5 space-y-4" onSubmit={createProduct}>
              <div className="grid gap-3 lg:grid-cols-4">
                <Input label="Product name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", slugify(value))} />
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
                  <select
                    value={form.category}
                    onChange={(event) => updateForm("category", event.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                  >
                    <option value="">Select category</option>
                    {categories.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Input label="SKU" value={form.sku} onChange={(value) => updateForm("sku", value)} />
                <Input label="Price" value={form.price} onChange={(value) => updateForm("price", value)} type="number" />
                <Input label="Discount price" value={form.discountPrice} onChange={(value) => updateForm("discountPrice", value)} type="number" />
                <Input label="Initial stock" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
                <Input label="Sale label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <Textarea label="Short description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
                <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
              </div>
              <div className="grid gap-3 lg:grid-cols-3">
                <Input label="Image URLs, comma separated" value={form.images} onChange={(value) => updateForm("images", value)} />
                <Input label="Sizes, comma separated" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
                <Input label="Colors, comma separated" value={form.colors} onChange={(value) => updateForm("colors", value)} />
                <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
                <Input label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                  Active
                </label>
                <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateForm("isFeatured", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                  Featured
                </label>
                <button type="submit" disabled={isCreating || !form.category} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
                  {isCreating ? "Creating..." : "Create product"}
                </button>
              </div>
            </form>
          </section>

          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px_160px_170px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search product, slug, SKU, tag"
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              />
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All categories</option>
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
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
              <select
                value={isFeatured}
                onChange={(event) => {
                  setIsFeatured(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All featured</option>
                <option value="true">Featured</option>
                <option value="false">Not featured</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Stock</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
                        Loading products...
                      </td>
                    </tr>
                  ) : products.length ? (
                    products.map((product) => (
                      <tr key={product._id} className="hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{product.name}</p>
                          <p className="mt-1 text-slate-500">{product.sku} | {product.slug}</p>
                        </td>
                        <td className="px-4 py-4 font-medium text-slate-700">{categoryName(product.category)}</td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{formatMoney(product.discountPrice ?? product.price)}</p>
                          {product.discountPrice !== null ? <p className="mt-1 text-xs text-slate-400 line-through">{formatMoney(product.price)}</p> : null}
                        </td>
                        <td className="px-4 py-4 font-medium text-slate-700">{product.stock}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${product.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                              {product.isActive ? "Active" : "Inactive"}
                            </span>
                            {product.isFeatured ? <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-200">Featured</span> : null}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Link href={`/products/${product._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
                        No products found.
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

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}
