"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import { apiFetch } from "../lib/api";
import type { Category, CategoryListResponse } from "../categories/types";
import type { Collection, CollectionBannerPosition, CollectionDetailResponse, CollectionLayout, CollectionListResponse, CollectionSourceType } from "./types";
import { ask } from "../components/AskWindow";

const sourceTypes: CollectionSourceType[] = ["manual", "category", "tag", "sale", "latest", "featured"];
const layouts: CollectionLayout[] = ["grid", "editorial", "compact"];
const bannerPositions: CollectionBannerPosition[] = ["top", "inline", "hidden"];

const sourceLabels: Record<CollectionSourceType, string> = {
  manual: "Selected products",
  category: "Products from a category",
  tag: "Products with tags",
  sale: "Sale products",
  latest: "Latest products",
  featured: "Featured products"
};

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  mobileImage: "",
  sourceType: "category" as CollectionSourceType,
  linkedCategory: "",
  linkedProducts: "",
  productTags: "",
  filterCategories: "",
  filterSizes: "",
  filterColors: "",
  minPrice: "",
  maxPrice: "",
  inStockOnly: false,
  sortOrder: "0",
  isActive: true,
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  ogImage: "",
  layout: "grid" as CollectionLayout,
  productsPerRow: "4",
  showFilters: true,
  showSorting: true,
  bannerPosition: "top" as CollectionBannerPosition
};

type CollectionForm = typeof emptyForm;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitValues = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);

const categoryValue = (value: Collection["linkedCategory"]) => (typeof value === "string" ? value : value?._id ?? "");
const categoryName = (value: Collection["linkedCategory"]) => (typeof value === "string" ? value : value?.name ?? "None");

const payloadFromForm = (form: CollectionForm) => ({
  name: form.name,
  slug: form.slug || slugify(form.name),
  description: form.description,
  image: form.image,
  mobileImage: form.mobileImage,
  sourceType: form.sourceType,
  linkedCategory: form.sourceType === "category" ? form.linkedCategory || null : null,
  linkedProducts: form.sourceType === "manual" ? splitValues(form.linkedProducts) : [],
  productTags: form.sourceType === "tag" ? splitValues(form.productTags) : [],
  filterCategories: splitValues(form.filterCategories),
  filterSizes: splitValues(form.filterSizes),
  filterColors: splitValues(form.filterColors),
  minPrice: form.minPrice ? Number(form.minPrice) : null,
  maxPrice: form.maxPrice ? Number(form.maxPrice) : null,
  inStockOnly: form.inStockOnly,
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  metaTitle: form.metaTitle,
  metaDescription: form.metaDescription,
  metaKeywords: splitValues(form.metaKeywords),
  ogImage: form.ogImage,
  layout: form.layout,
  productsPerRow: Number(form.productsPerRow),
  showFilters: form.showFilters,
  showSorting: form.showSorting,
  bannerPosition: form.bannerPosition
});

const formFromCollection = (collection: Collection): CollectionForm => ({
  name: collection.name,
  slug: collection.slug,
  description: collection.description,
  image: collection.image,
  mobileImage: collection.mobileImage ?? "",
  sourceType: collection.sourceType,
  linkedCategory: categoryValue(collection.linkedCategory),
  linkedProducts: collection.linkedProducts.join(", "),
  productTags: collection.productTags.join(", "),
  filterCategories: collection.filterCategories.join(", "),
  filterSizes: collection.filterSizes.join(", "),
  filterColors: collection.filterColors.join(", "),
  minPrice: collection.minPrice === null ? "" : String(collection.minPrice),
  maxPrice: collection.maxPrice === null ? "" : String(collection.maxPrice),
  inStockOnly: collection.inStockOnly,
  sortOrder: String(collection.sortOrder),
  isActive: collection.isActive,
  metaTitle: collection.metaTitle,
  metaDescription: collection.metaDescription,
  metaKeywords: collection.metaKeywords.join(", "),
  ogImage: collection.ogImage,
  layout: collection.layout,
  productsPerRow: String(collection.productsPerRow),
  showFilters: collection.showFilters,
  showSorting: collection.showSorting,
  bannerPosition: collection.bannerPosition
});

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<CollectionForm>(emptyForm);
  const [editForm, setEditForm] = useState<CollectionForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "100" });
    if (search.trim()) params.set("search", search.trim());
    return params.toString();
  }, [search]);

  const loadCollections = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [collectionsResponse, categoriesResponse] = await Promise.all([
        apiFetch<CollectionListResponse>(`/api/collections?${query}`),
        apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100")
      ]);
      setCollections(collectionsResponse.data?.collections ?? []);
      setCategories(categoriesResponse.data?.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load collections");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCollections();
  }, [query]);

  const updateForm = (field: keyof CollectionForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      if (field === "slug" && typeof value === "string") next.slug = slugify(value);
      return next;
    });
  };

  const updateEditForm = (field: keyof CollectionForm, value: string | boolean) => {
    setEditForm((current) => ({ ...current, [field]: field === "slug" && typeof value === "string" ? slugify(value) : value }));
  };

  const createCollection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<CollectionDetailResponse>("/api/collections", { method: "POST", body: JSON.stringify(payloadFromForm(form)) });
      setForm(emptyForm);
      setMessage("Collection created. You can now link navigation to it.");
      await loadCollections();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create collection");
    } finally {
      setIsSaving(false);
    }
  };

  const saveCollection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<CollectionDetailResponse>(`/api/collections/${editingId}`, { method: "PATCH", body: JSON.stringify(payloadFromForm(editForm)) });
      setEditingId("");
      setMessage("Collection updated.");
      await loadCollections();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update collection");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteCollection = async (collection: Collection) => {
    if (!(await ask({ title: `Delete the collection "${collection.name}"?`, text: "Its page is gone from your store, and you cannot undo this. The products in it stay.", yes: "Delete", danger: true }))) return;
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/collections/${collection._id}`, { method: "DELETE" });
      setMessage("Collection deleted.");
      await loadCollections();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete collection");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6">
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Fashion merchandising</p>
            <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Collections</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
              Create Shopify-style collection pages like Kids, Western, Eid Sale, Shoes, Bags, or New Arrivals. Each collection controls which products appear on that page, then Navigation links to it.
            </p>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
                <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Create collection page</h2>
                <p className="mt-1 text-sm leading-6 text-zinc-400">Start simple: name the page, choose which products appear, then add it to Navigation.</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300">Example: Kids to /collections/kids</div>
            </div>
            <form onSubmit={createCollection} className="mt-4 space-y-4">
              <CollectionFields form={form} categories={categories} onChange={updateForm} />
              <button disabled={isSaving} className="h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{isSaving ? "Saving..." : "Create collection"}</button>
            </form>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="border-b border-zinc-800 bg-zinc-900/70 p-4">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search collections" className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Store link</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-500">Loading collections...</td></tr> : null}
                  {!isLoading && collections.map((collection) => (
                    <tr key={collection._id} className="align-top">
                      {editingId === collection._id ? (
                        <td colSpan={5} className="px-4 py-4">
                          <form onSubmit={saveCollection} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
                            <CollectionFields form={editForm} categories={categories} onChange={updateEditForm} />
                            <div className="grid gap-2 sm:flex">
                              <button disabled={isSaving} className="h-10 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-500">Save</button>
                              <button type="button" onClick={() => setEditingId("")} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300">Cancel</button>
                            </div>
                          </form>
                        </td>
                      ) : (
                        <>
                          <td className="px-4 py-4">
                            <p className="font-bold text-white">{collection.name}</p>
                            <p className="mt-1 text-xs text-zinc-500">{collection.description || "No description"}</p>
                            <p className="mt-2 text-xs font-semibold text-zinc-500">Layout: {collection.layout} | {collection.productsPerRow} per row</p>
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-semibold text-zinc-300">{sourceLabels[collection.sourceType]}</p>
                            <p className="mt-1 text-xs text-zinc-500">{collection.sourceType === "category" ? categoryName(collection.linkedCategory) : collection.productTags.join(", ") || "Automatic"}</p>
                          </td>
                          <td className="px-4 py-4 font-semibold text-zinc-300">/collections/{collection.slug}</td>
                          <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${collection.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-500"}`}>{collection.isActive ? "Active" : "Inactive"}</span></td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => { setEditingId(collection._id); setEditForm(formFromCollection(collection)); }} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300">Edit</button>
                              <button type="button" onClick={() => void deleteCollection(collection)} className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300">Delete</button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                  {!isLoading && !collections.length ? <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-500">No collections found.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function CollectionFields({ form, categories, onChange }: { form: CollectionForm; categories: Category[]; onChange: (field: keyof CollectionForm, value: string | boolean) => void }) {
  const previewSlug = form.slug || slugify(form.name) || "collection-slug";

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <StepNumber value="1" />
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Collection page identity</h3>
            <p className="mt-1 text-sm text-zinc-500">This creates a storefront page customers can open from navigation.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr_160px]">
              <Input label="Collection name" helper="Example: Kids, Western, Shoes, Eid Sale" value={form.name} onChange={(value) => onChange("name", value)} />
              <Input label="Page URL slug" helper={`Preview: /collections/${previewSlug}`} value={form.slug} onChange={(value) => onChange("slug", value)} />
              <Input label="Sort order" helper="Lower shows first." type="number" value={form.sortOrder} onChange={(value) => onChange("sortOrder", value)} />
            </div>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <Input label="Short description" value={form.description} onChange={(value) => onChange("description", value)} />
              <Checkbox label="Show collection on store" checked={form.isActive} onChange={(value) => onChange("isActive", value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <StepNumber value="2" />
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Which products should appear?</h3>
            <p className="mt-1 text-sm text-zinc-500">Choose the rule that matches the client request. For Kids, choose a Kids category or kids tag.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <SelectInput label="Product source" value={form.sourceType} options={sourceTypes} labels={sourceLabels} onChange={(value) => onChange("sourceType", value)} />
              {form.sourceType === "category" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-zinc-300">Choose category</span>
                  <select value={form.linkedCategory} onChange={(event) => onChange("linkedCategory", event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500">
                    <option value="">Select category</option>
                    {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
                  </select>
                  <span className="mt-1 block text-xs leading-5 text-zinc-500">Best for simple client pages like Kids or Shoes.</span>
                </label>
              ) : null}
              {form.sourceType === "tag" ? <Input label="Product tags" helper="Comma separated, example: kids, western, summer" value={form.productTags} onChange={(value) => onChange("productTags", value)} /> : null}
              {form.sourceType === "manual" ? <Input label="Selected product IDs" helper="Comma separated product IDs for hand-picked products." value={form.linkedProducts} onChange={(value) => onChange("linkedProducts", value)} /> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <StepNumber value="3" />
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Optional product filters</h3>
            <p className="mt-1 text-sm text-zinc-500">Use these only when the collection needs extra control, like only in-stock red kids shirts.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <CategoryMultiSelect label="Limit to categories" value={form.filterCategories} categories={categories} onChange={(value) => onChange("filterCategories", value)} />
              <Input label="Sizes" helper="Comma separated: S, M, L, XL" value={form.filterSizes} onChange={(value) => onChange("filterSizes", value)} />
              <Input label="Colors" helper="Comma separated: black, white, red" value={form.filterColors} onChange={(value) => onChange("filterColors", value)} />
              <Input label="Minimum price" type="number" value={form.minPrice} onChange={(value) => onChange("minPrice", value)} />
              <Input label="Maximum price" type="number" value={form.maxPrice} onChange={(value) => onChange("maxPrice", value)} />
              <Checkbox label="Only show in-stock products" checked={form.inStockOnly} onChange={(value) => onChange("inStockOnly", value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <StepNumber value="4" />
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Images and display</h3>
            <p className="mt-1 text-sm text-zinc-500">Control how this collection page appears on the storefront.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <PhotosField single label="Photo" value={form.image ? [form.image] : []} onChange={([url = ""]) => onChange("image", url)} />
              <PhotosField single label="Photo for phones (optional)" hint="When this is empty, phones show the other photo." value={form.mobileImage ? [form.mobileImage] : []} onChange={([url = ""]) => onChange("mobileImage", url)} />
            </div>
            <div className="mt-3 grid gap-4 lg:grid-cols-4">
              <SelectInput label="Layout" value={form.layout} options={layouts} labels={{ grid: "Grid", editorial: "Editorial", compact: "Compact" }} onChange={(value) => onChange("layout", value)} />
              <Input label="Products per row" type="number" value={form.productsPerRow} onChange={(value) => onChange("productsPerRow", value)} />
              <SelectInput label="Banner position" value={form.bannerPosition} options={bannerPositions} labels={{ top: "Top", inline: "Inline", hidden: "Hidden" }} onChange={(value) => onChange("bannerPosition", value)} />
                  <div className="flex flex-wrap items-end gap-3">
                <Checkbox label="Show filters" checked={form.showFilters} onChange={(value) => onChange("showFilters", value)} />
                <Checkbox label="Show sorting" checked={form.showSorting} onChange={(value) => onChange("showSorting", value)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <StepNumber value="5" />
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Search and social preview</h3>
            <p className="mt-1 text-sm text-zinc-500">Optional SEO fields for a more professional collection page.</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Input label="SEO title" value={form.metaTitle} onChange={(value) => onChange("metaTitle", value)} />
              <Input label="SEO description" value={form.metaDescription} onChange={(value) => onChange("metaDescription", value)} />
              <Input label="SEO keywords" helper="Comma separated keywords" value={form.metaKeywords} onChange={(value) => onChange("metaKeywords", value)} />
              <PhotosField single label="Photo for shared links" hint="Shown when somebody shares a link to this collection on WhatsApp or Facebook. A wide photo works best." value={form.ogImage ? [form.ogImage] : []} onChange={([url = ""]) => onChange("ogImage", url)} />
            </div>
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">After saving</p>
              <p className="mt-1 text-sm font-semibold text-white">Add this collection to Navigation as: {form.name || "Collection"} to /collections/{previewSlug}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepNumber({ value }: { value: string }) {
  return <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-black text-zinc-950 shadow-sm">{value}</div>;
}

function Input({ label, value, onChange, type = "text", helper }: { label: string; value: string; onChange: (value: string) => void; type?: string; helper?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
      {helper ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span> : null}
    </label>
  );
}

function CategoryMultiSelect({ label, value, categories, onChange }: { label: string; value: string; categories: Category[]; onChange: (value: string) => void }) {
  const selected = splitValues(value);

  const toggleCategory = (categoryId: string) => {
    const next = selected.includes(categoryId) ? selected.filter((item) => item !== categoryId) : [...selected, categoryId];
    onChange(next.join(", "));
  };

  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <div className="max-h-28 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-900 p-2">
        {categories.length ? categories.map((category) => (
          <label key={category._id} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800">
            <input type="checkbox" checked={selected.includes(category._id)} onChange={() => toggleCategory(category._id)} className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
            {category.name}
          </label>
        )) : <p className="px-2 py-2 text-xs text-zinc-500">No categories available.</p>}
      </div>
      <span className="mt-1 block text-xs leading-5 text-zinc-500">Optional extra category filter.</span>
    </div>
  );
}

function SelectInput({ label, value, options, labels, onChange }: { label: string; value: string; options: string[]; labels: Record<string, string>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
        {options.map((option) => <option key={option} value={option}>{labels[option]}</option>)}
      </select>
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 sm:w-fit">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </label>
  );
}
