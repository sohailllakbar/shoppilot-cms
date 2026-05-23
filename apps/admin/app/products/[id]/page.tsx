"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { Category, CategoryListResponse, Product, ProductDetailResponse } from "../types";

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
const categoryId = (category: Product["category"]) => (typeof category === "string" ? category : category._id);
const categoryName = (category: Product["category"]) => (typeof category === "string" ? category : category.name);

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params.id;
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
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
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const syncForm = (loadedProduct: Product | null) => {
    setProduct(loadedProduct);
    setForm({
      name: loadedProduct?.name ?? "",
      slug: loadedProduct?.slug ?? "",
      category: loadedProduct ? categoryId(loadedProduct.category) : "",
      price: String(loadedProduct?.price ?? 0),
      discountPrice: loadedProduct?.discountPrice === null || loadedProduct?.discountPrice === undefined ? "" : String(loadedProduct.discountPrice),
      stock: String(loadedProduct?.stock ?? 0),
      sku: loadedProduct?.sku ?? "",
      shortDescription: loadedProduct?.shortDescription ?? "",
      description: loadedProduct?.description ?? "",
      images: loadedProduct?.images.join(", ") ?? "",
      sizes: loadedProduct?.sizes.join(", ") ?? "",
      colors: loadedProduct?.colors.join(", ") ?? "",
      tags: loadedProduct?.tags.join(", ") ?? "",
      saleLabel: loadedProduct?.saleLabel ?? "",
      metaTitle: loadedProduct?.metaTitle ?? "",
      metaDescription: loadedProduct?.metaDescription ?? "",
      isFeatured: loadedProduct?.isFeatured ?? false,
      isActive: loadedProduct?.isActive ?? true
    });
  };

  const loadProduct = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`);
      syncForm(response.data?.product ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load product");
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
    void loadProduct();
    void loadCategories();
  }, [productId]);

  const updateForm = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`, {
        method: "PATCH",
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
      syncForm(response.data?.product ?? null);
      setMessage("Product updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update product");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProduct = async () => {
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/products/${productId}`, { method: "DELETE" });
      router.replace("/products");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete product");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/products" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to products
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{product?.name ?? "Product detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{product?.sku ?? "Loading product catalog data..."}</p>
            </div>
            {product ? (
              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${product.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                  {product.isActive ? "Active" : "Inactive"}
                </span>
                {product.isFeatured ? <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-200">Featured</span> : null}
              </div>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading product...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

          {product ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Price" value={formatMoney(product.discountPrice ?? product.price)} />
                <InfoCard label="Stock" value={String(product.stock)} />
                <InfoCard label="Category" value={categoryName(product.category)} />
                <InfoCard label="Images" value={String(product.images.length)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[1fr_0.75fr]">
                <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveProduct}>
                  <h2 className="text-lg font-semibold text-slate-950">Product details</h2>
                  <div className="mt-5 grid gap-3 lg:grid-cols-2">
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
                    <Input label="Stock" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
                    <Input label="Sale label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
                  </div>
                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    <Textarea label="Short description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
                    <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
                  </div>
                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    <Input label="Image URLs, comma separated" value={form.images} onChange={(value) => updateForm("images", value)} />
                    <Input label="Sizes, comma separated" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
                    <Input label="Colors, comma separated" value={form.colors} onChange={(value) => updateForm("colors", value)} />
                    <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                    <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
                    <Input label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                      <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                      Active
                    </label>
                    <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                      <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateForm("isFeatured", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                      Featured
                    </label>
                    <button type="submit" disabled={isSaving} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
                      {isSaving ? "Saving..." : "Save product"}
                    </button>
                  </div>
                </form>

                <div className="space-y-4">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Product preview</h2>
                    <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      {product.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.images[0]} alt={product.name} className="aspect-[4/3] w-full object-cover" />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center text-sm font-semibold text-slate-400">No image</div>
                      )}
                    </div>
                    <div className="mt-4 space-y-2">
                      <p className="font-semibold text-slate-950">{product.name}</p>
                      <p className="text-sm text-slate-500">{product.shortDescription || "No short description"}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {product.tags.length ? product.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{tag}</span>) : null}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">Delete removes the product from the catalog API. Use carefully when inventory or orders may reference it.</p>
                    <button type="button" onClick={deleteProduct} className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50">
                      Delete product
                    </button>
                  </section>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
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
