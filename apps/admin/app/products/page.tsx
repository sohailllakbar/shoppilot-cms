"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import type { ProductAnalytics } from "../analytics/types";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import { ProductAttributesEditor } from "./ProductAttributesEditor";
import type {
  Category,
  CategoryListResponse,
  Product,
  ProductDetailResponse,
  ProductListResponse,
} from "./types";
import type { ProductAttributeValue, ProductOption, ProductVariant } from "./types";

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
const categoryName = (category: Product["category"]) => {
  if (!category) return "No category";
  return typeof category === "string" ? category : category.name;
};
const productFormDefaults = {
  name: "",
  slug: "",
  category: "",
  price: "0",
  discountPrice: "",
  stock: "0",
  sku: "",
  shortDescription: "",
  description: "",
  images: [] as string[],
  sizes: "",
  colors: "",
  tags: "",
  saleLabel: "",
  metaTitle: "",
  metaDescription: "",
  isFeatured: false,
  isActive: true,
};

const defaultAttributes: ProductAttributeValue[] = [];
const defaultOptions: ProductOption[] = [];
const defaultVariants: ProductVariant[] = [];

const isValidUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const validateProductForm = (form: typeof productFormDefaults) => {
  const price = Number(form.price);
  const discountPrice = form.discountPrice ? Number(form.discountPrice) : null;
  const stock = Number(form.stock);

  if (!form.name.trim()) return "Product name is required.";
  if (!form.slug.trim() && !form.name.trim()) return "Product slug is required.";
  if (!form.category) return "Category is required.";
  if (!form.sku.trim()) return "SKU is required.";
  if (!Number.isFinite(price) || price < 0) return "Price must be zero or greater.";
  if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0))
    return "Discount price must be zero or greater.";
  if (discountPrice !== null && discountPrice > price)
    return "Discount price cannot be greater than price.";
  if (!Number.isInteger(stock) || stock < 0) return "Stock must be a whole number zero or greater.";
  if (form.images.some((url) => !isValidUrl(url))) return "One photo link does not work. Please remove it and add the photo again.";

  return "";
};

export default function ProductsPage() {
  const { formatMoney, symbol } = useMoney();
  const toast = useAdminToast();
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
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [error, setError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);
  const [catalogSummary, setCatalogSummary] = useState<ProductAnalytics | null>(null);
  const [deletingProductId, setDeletingProductId] = useState("");
  const [form, setForm] = useState(productFormDefaults);
  const [attributes, setAttributes] = useState<ProductAttributeValue[]>(defaultAttributes);
  const [options, setOptions] = useState<ProductOption[]>(defaultOptions);
  const [variants, setVariants] = useState<ProductVariant[]>(defaultVariants);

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

  const hasUnsavedProductDraft = useMemo(
    () =>
      JSON.stringify(form) !== JSON.stringify(productFormDefaults) ||
      attributes.length > 0 ||
      options.length > 0 ||
      variants.length > 0,
    [attributes.length, form, options.length, variants.length]
  );

  useEffect(() => {
    if (!hasUnsavedProductDraft) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedProductDraft]);

  const updateForm = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug)
        next.slug = slugify(value);
      return next;
    });
  };

  const resetForm = () => {
    setForm(productFormDefaults);
    setAttributes(defaultAttributes);
    setOptions(defaultOptions);
    setVariants(defaultVariants);
  };

  const generateAiCopy = async () => {
    if (!form.name.trim()) {
      toast.error("Enter a product name before generating AI copy.");
      return;
    }
    setIsGeneratingCopy(true);
    try {
      const categoryLabel = categories.find((item) => item._id === form.category)?.name;
      const keyFeatures = [...splitList(form.tags), ...splitList(form.colors), ...splitList(form.sizes)].slice(0, 20);
      const response = await apiFetch<{
        shortDescription: string;
        description: string;
        metaTitle: string;
        metaDescription: string;
      }>("/api/products/ai/copy", {
        method: "POST",
        body: JSON.stringify({
          productName: form.name,
          category: categoryLabel,
          keyFeatures,
          price: form.price ? Number(form.price) : undefined,
        }),
      });
      const copy = response.data;
      if (copy) {
        setForm((current) => ({
          ...current,
          shortDescription: copy.shortDescription,
          description: copy.description,
          metaTitle: copy.metaTitle,
          metaDescription: copy.metaDescription,
        }));
        toast.success("AI draft generated — review before saving.");
      }
    } catch (generateError) {
      toast.error(getApiErrorMessage(generateError, "Unable to generate AI copy"));
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const createProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setError("");
    const validationError = validateProductForm(form);
    if (validationError) {
      toast.error(validationError);
      setIsCreating(false);
      return;
    }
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
          images: form.images,
          sizes: splitList(form.sizes),
          colors: splitList(form.colors),
          attributes,
          options,
          variants,
          tags: splitList(form.tags),
          saleLabel: form.saleLabel,
          metaTitle: form.metaTitle,
          metaDescription: form.metaDescription,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
        }),
      });
      resetForm();
      toast.success("Product created successfully.");
      await loadProducts();
      await loadCatalogSummary();
    } catch (createError) {
      const createMessage =
        createError instanceof Error ? createError.message : "Unable to create product";
      toast.error(createMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Delete product "${product.name}" permanently? This cannot be undone.`,
    );
    if (!confirmed) return;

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
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                Catalog
              </p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Product Management
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Create products, manage catalog data, pricing, SKU, stock, and visibility.
              </p>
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
                  href="#create-product"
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
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(240px,1fr)_210px_170px_170px]">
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
                          <div className="text-xs text-zinc-500 mt-1 font-mono">{product.sku}</div>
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

          {/* ==================== PROFESSIONAL CREATE PRODUCT FORM ==================== */}
          <section
            id="create-product"
            className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl sm:p-6 xl:p-8"
          >
            <div className="mb-8">
              <h2 className="font-admin-heading text-2xl font-semibold text-white sm:text-3xl">
                Create New Product
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Fill the basic information below. Variants and advanced settings can be added later.
              </p>
            </div>

            <form className="space-y-5" onSubmit={createProduct}>
              {/* Basic Information */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Basic Information
                </p>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Input
                    label="Product Name"
                    value={form.name}
                    onChange={(value) => updateForm("name", value)}
                  />
                  <Input
                    label="Slug"
                    value={form.slug}
                    onChange={(value) => updateForm("slug", slugify(value))}
                  />
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-zinc-400">Category</span>
                    <select
                      value={form.category}
                      onChange={(event) => updateForm("category", event.target.value)}
                      className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Select Category</option>
                      {categories.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Input
                    label="SKU"
                    value={form.sku}
                    onChange={(value) => updateForm("sku", value)}
                  />
                  <Input
                    label="Sale Label"
                    value={form.saleLabel}
                    onChange={(value) => updateForm("saleLabel", value)}
                  />
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">
                  Pricing & Stock
                </p>
                <div className="grid gap-4 lg:grid-cols-3">
                  <Input
                    label={`Regular Price (${symbol})`}
                    value={form.price}
                    onChange={(value) => updateForm("price", value)}
                    type="number"
                  />
                  <Input
                    label={`Discount Price (${symbol})`}
                    value={form.discountPrice}
                    onChange={(value) => updateForm("discountPrice", value)}
                    type="number"
                  />
                  <Input
                    label="Initial Stock Quantity"
                    value={form.stock}
                    onChange={(value) => updateForm("stock", value)}
                    type="number"
                  />
                </div>
              </div>

              {/* Descriptions */}
              <div className="grid gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5 lg:grid-cols-2">
                <div className="flex items-center justify-between lg:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    Descriptions
                  </p>
                  <button
                    type="button"
                    onClick={generateAiCopy}
                    disabled={isGeneratingCopy}
                    className="rounded-xl border border-emerald-700/60 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
                  >
                    {isGeneratingCopy ? "Generating..." : "✨ Generate with AI"}
                  </button>
                </div>
                <Textarea
                  label="Short Description"
                  value={form.shortDescription}
                  onChange={(value) => updateForm("shortDescription", value)}
                />
                <Textarea
                  label="Full Description"
                  value={form.description}
                  onChange={(value) => updateForm("description", value)}
                />
              </div>

              {/* Media & SEO */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">Media & SEO</p>
                <PhotosField label="Photos" hint="The first photo is the one shoppers see in lists. You can choose many photos at once." value={form.images} onChange={(images) => setForm((current) => ({ ...current, images }))} />
                <div className="mt-4 grid gap-4">
                  <Input
                    label="Meta Title"
                    value={form.metaTitle}
                    onChange={(value) => updateForm("metaTitle", value)}
                  />
                </div>
                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  <Input
                    label="Sizes (comma separated)"
                    value={form.sizes}
                    onChange={(value) => updateForm("sizes", value)}
                  />
                  <Input
                    label="Colors (comma separated)"
                    value={form.colors}
                    onChange={(value) => updateForm("colors", value)}
                  />
                  <Input
                    label="Tags (comma separated)"
                    value={form.tags}
                    onChange={(value) => updateForm("tags", value)}
                  />
                </div>
                <Input
                  label="Meta Description"
                  value={form.metaDescription}
                  onChange={(value) => updateForm("metaDescription", value)}
                  className="mt-4"
                />
              </div>

              {/* Attributes */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">
                  Attributes & Variants
                </p>
                <ProductAttributesEditor
                  attributes={attributes}
                  options={options}
                  variants={variants}
                  photos={form.images}
                  baseSku={form.sku}
                  baseStock={Number(form.stock || 0)}
                  onAttributesChange={setAttributes}
                  onOptionsChange={setOptions}
                  onVariantsChange={setVariants}
                />
              </div>

              {/* Visibility */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">
                  Visibility Settings
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 transition hover:border-zinc-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => updateForm("isActive", e.target.checked)}
                      className="h-5 w-5 accent-emerald-500"
                    />
                    <div>
                      <p className="font-medium text-white">Active</p>
                      <p className="text-sm text-zinc-400">Product is visible in the store</p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 transition hover:border-zinc-700">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => updateForm("isFeatured", e.target.checked)}
                      className="h-5 w-5 accent-emerald-500"
                    />
                    <div>
                      <p className="font-medium text-white">Featured Product</p>
                      <p className="text-sm text-zinc-400">
                        Show on homepage and featured sections
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="min-h-12 w-full rounded-2xl bg-emerald-500 px-8 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-700 disabled:text-zinc-400 sm:w-auto"
                >
                  {isCreating ? "Creating Product..." : "Create Product"}
                </button>
              </div>
            </form>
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

function Input({
  label,
  value,
  onChange,
  type = "text",
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-400">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm leading-6 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
