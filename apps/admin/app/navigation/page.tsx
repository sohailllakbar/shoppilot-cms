"use client";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiBaseUrl, apiFetch, type ApiResponse } from "../lib/api";
import { getToken } from "../lib/auth";
import type { Category, CategoryListResponse } from "../categories/types";
import type { Collection, CollectionListResponse } from "../collections/types";
import type { PageListResponse, CmsPage } from "../pages/types";
import type { Product, ProductListResponse } from "../products/types";
import type { SettingsResponse, StoreSettings } from "../settings/types";
import type { UploadImageResponse } from "../uploads/types";
import type { NavigationDetailResponse, NavigationItem, NavigationLinkType, NavigationListResponse, NavigationLocation } from "./types";

const locations: NavigationLocation[] = ["header", "footer", "mobile"];
const allowedLogoTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxLogoSize = 5 * 1024 * 1024;
const destinationChoices = ["dropdown", "system", "collection", "category", "product", "page", "custom"] as const;
type DestinationChoice = (typeof destinationChoices)[number];

const locationLabels: Record<NavigationLocation, string> = {
  header: "Top navbar",
  footer: "Footer",
  mobile: "Mobile menu"
};

const linkTypeLabels: Record<NavigationLinkType, string> = {
  dropdown: "Dropdown heading",
  collection: "Collection",
  custom: "Simple page or URL",
  category: "Category page",
  product: "Product page",
  page: "CMS page"
};

const destinationHelp: Record<NavigationLinkType, string> = {
  dropdown: "This item only opens a dropdown. Add child menu items under it.",
  collection: "Choose a collection like Western, Shoes, Eid Sale, or New Arrivals. This opens /collections/collection-slug.",
  custom: "Use any internal URL or full external website URL.",
  category: "Choose a product category. This opens /categories/category-slug.",
  product: "Choose one product. This opens /products/product-slug.",
  page: "Choose a CMS page like About, Size Guide, or Privacy Policy."
};

const destinationChoiceLabels: Record<DestinationChoice, string> = {
  dropdown: "Only open dropdown",
  system: "Built-in store page",
  collection: "Collection",
  category: "Category",
  product: "Product",
  page: "CMS page",
  custom: "Custom URL"
};

const systemPages = [
  { label: "Home", value: "/" },
  { label: "All Products", value: "/products" },
  { label: "All Categories", value: "/categories" },
  { label: "Cart", value: "/cart" },
  { label: "Wishlist", value: "/wishlist" },
  { label: "Account", value: "/account" },
  { label: "Track your order", value: "/track-order" },
  { label: "Contact", value: "/contact" }
];

const emptyForm = {
  label: "",
  location: "header" as NavigationLocation,
  linkType: "custom" as NavigationLinkType,
  linkValue: "",
  parentId: "",
  sortOrder: "0",
  isActive: true,
  opensInNewTab: false
};

type NavigationForm = typeof emptyForm;
type HeaderSettingsForm = {
  storeName: string;
  logo: string;
  logoPublicId: string;
  headerLogoEnabled: boolean;
  headerStoreNameEnabled: boolean;
  headerSearchEnabled: boolean;
  headerAccountEnabled: boolean;
  headerWishlistEnabled: boolean;
  headerCartEnabled: boolean;
  headerCartLabel: string;
};

const defaultHeaderSettings: HeaderSettingsForm = {
  storeName: "",
  logo: "",
  logoPublicId: "",
  headerLogoEnabled: true,
  headerStoreNameEnabled: true,
  headerSearchEnabled: true,
  headerAccountEnabled: true,
  headerWishlistEnabled: true,
  headerCartEnabled: true,
  headerCartLabel: "Basket"
};

const headerFormFromSettings = (settings: StoreSettings | null): HeaderSettingsForm => ({
  storeName: settings?.storeName || "",
  logo: settings?.logo || "",
  logoPublicId: settings?.logoPublicId || "",
  headerLogoEnabled: settings?.headerLogoEnabled ?? true,
  headerStoreNameEnabled: settings?.headerStoreNameEnabled ?? true,
  headerSearchEnabled: settings?.headerSearchEnabled ?? true,
  headerAccountEnabled: settings?.headerAccountEnabled ?? true,
  headerWishlistEnabled: settings?.headerWishlistEnabled ?? true,
  headerCartEnabled: settings?.headerCartEnabled ?? true,
  headerCartLabel: settings?.headerCartLabel || "Basket"
});

const formatLabel = (value: string) => value.replaceAll("_", " ");

const readSortOrder = (value: string) => {
  const sortOrder = Number(value);
  if (!Number.isFinite(sortOrder) || sortOrder < 0) {
    throw new Error("Position must be a valid number of 0 or higher.");
  }
  return sortOrder;
};

const payloadFromForm = (form: NavigationForm) => ({
  label: form.label.trim(),
  location: form.location,
  linkType: form.linkType,
  linkValue: form.linkType === "dropdown" ? "#" : form.linkValue.trim(),
  parentId: form.parentId.trim() || null,
  sortOrder: readSortOrder(form.sortOrder),
  isActive: form.isActive,
  opensInNewTab: form.opensInNewTab
});

const formFromItem = (item: NavigationItem): NavigationForm => ({
  label: item.label,
  location: item.location,
  linkType: item.linkType,
  linkValue: item.linkValue,
  parentId: item.parentId ?? "",
  sortOrder: String(item.sortOrder),
  isActive: item.isActive,
  opensInNewTab: item.opensInNewTab
});

const destinationChoiceFromForm = (form: NavigationForm): DestinationChoice => {
  if (form.linkType === "dropdown") return "dropdown";
  if (form.linkType === "custom" && systemPages.some((page) => page.value === form.linkValue)) return "system";
  return form.linkType;
};

const storefrontPathFromForm = (form: NavigationForm) => {
  if (form.linkType === "dropdown") return "Dropdown only";
  if (form.linkType === "collection") return form.linkValue ? `/collections/${form.linkValue}` : "Choose a collection";
  if (form.linkType === "category") return form.linkValue ? `/categories/${form.linkValue}` : "Choose a category";
  if (form.linkType === "product") return form.linkValue ? `/products/${form.linkValue}` : "Choose a product";
  if (form.linkType === "page") return form.linkValue ? `/pages/${form.linkValue}` : "Choose a page";
  return form.linkValue || "Choose or enter a destination";
};

export default function NavigationPage() {
  const [items, setItems] = useState<NavigationItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [headerForm, setHeaderForm] = useState<HeaderSettingsForm>(defaultHeaderSettings);
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [form, setForm] = useState<NavigationForm>(emptyForm);
  const [editForm, setEditForm] = useState<NavigationForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [location, setLocation] = useState<NavigationLocation | "">("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "100", sortBy: "sortOrder", sortOrder: "asc" });
    if (location) params.set("location", location);
    if (search.trim()) params.set("search", search.trim());
    return params.toString();
  }, [location, search]);

  const parentOptions = items.filter((item) => item._id !== editingId);
  const activeHeaderCount = items.filter((item) => item.location === "header" && item.isActive).length;
  const logoSource = logoPreview || headerForm.logo;

  const loadItems = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [navigationResponse, collectionResponse, categoryResponse, productResponse, pageResponse, settingsResponse] = await Promise.all([
        apiFetch<NavigationListResponse>(`/api/navigation?${query}`),
        apiFetch<CollectionListResponse>("/api/collections?page=1&limit=100&isActive=true"),
        apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100"),
        apiFetch<ProductListResponse>("/api/products?page=1&limit=100&isActive=true"),
        apiFetch<PageListResponse>("/api/pages?page=1&limit=100&status=published"),
        apiFetch<SettingsResponse>("/api/settings")
      ]);
      setItems(navigationResponse.data?.navigationItems ?? []);
      setCollections(collectionResponse.data?.collections ?? []);
      setCategories(categoryResponse.data?.items ?? []);
      setProducts(productResponse.data?.items ?? []);
      setPages(pageResponse.data?.pages ?? []);
      const loadedSettings = settingsResponse.data?.settings ?? null;
      setHeaderForm(headerFormFromSettings(loadedSettings));
      setLogoPreview("");
      setSelectedLogo(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load navigation");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, [query]);

  useEffect(() => {
    return () => {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const createItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<NavigationDetailResponse>("/api/navigation", { method: "POST", body: JSON.stringify(payloadFromForm(form)) });
      setForm(emptyForm);
      setMessage("Navigation item created.");
      await loadItems();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create navigation item");
    } finally {
      setIsSaving(false);
    }
  };

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<NavigationDetailResponse>(`/api/navigation/${editingId}`, { method: "PATCH", body: JSON.stringify(payloadFromForm(editForm)) });
      setEditingId("");
      setMessage("Navigation item updated.");
      await loadItems();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update navigation item");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (item: NavigationItem) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<NavigationDetailResponse>(`/api/navigation/${item._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !item.isActive }) });
      setMessage(`Navigation item ${item.isActive ? "deactivated" : "activated"}.`);
      await loadItems();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update navigation status");
    }
  };

  const deleteItem = async (item: NavigationItem) => {
    if (!window.confirm(`Delete navigation item "${item.label}"?`)) return;
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/navigation/${item._id}`, { method: "DELETE" });
      setMessage("Navigation item deleted.");
      await loadItems();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete navigation item");
    }
  };

  const chooseLogoFile = (file: File | null) => {
    setMessage("");
    setError("");
    if (!file) {
      setSelectedLogo(null);
      setLogoPreview("");
      return;
    }
    if (!allowedLogoTypes.includes(file.type)) {
      setSelectedLogo(null);
      setLogoPreview("");
      setError("Logo must be JPG, PNG, or WEBP.");
      return;
    }
    if (file.size > maxLogoSize) {
      setSelectedLogo(null);
      setLogoPreview("");
      setError("Logo must be 5MB or smaller.");
      return;
    }
    setSelectedLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const uploadSelectedLogo = async () => {
    if (!selectedLogo) return null;

    const formData = new FormData();
    formData.append("image", selectedLogo);
    const token = getToken();
    const response = await fetch(`${apiBaseUrl}/api/uploads/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData
    });
    const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<UploadImageResponse>;
    const uploadedImage = payload.data;

    if (!response.ok || !payload.success || !uploadedImage?.url || !uploadedImage.publicId) {
      throw new Error(payload.message || "Logo upload failed");
    }

    return uploadedImage;
  };

  const saveHeaderSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const uploadedLogo = await uploadSelectedLogo();
      const { storeName, ...headerSettingsPayload } = headerForm;
      const response = await apiFetch<SettingsResponse>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          ...headerSettingsPayload,
          ...(storeName.trim() ? { storeName: storeName.trim() } : {}),
          ...(uploadedLogo ? { logo: uploadedLogo.url, logoPublicId: uploadedLogo.publicId } : {})
        })
      });
      const updatedSettings = response.data?.settings ?? null;
      setHeaderForm(headerFormFromSettings(updatedSettings));
      setSelectedLogo(null);
      setLogoPreview("");
      setMessage("Header settings updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update header settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="p-5 sm:p-6">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Page Builder</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Navigation Builder</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage the full storefront header: left brand, center menu links, and right customer actions.</p>
            </div>
            <div className="grid border-t border-zinc-800 bg-zinc-900/50 sm:grid-cols-3">
              <Metric label="Menu items" value={isLoading ? "..." : String(items.length)} tone="sky" />
              <Metric label="Active header" value={isLoading ? "..." : String(activeHeaderCount)} tone="emerald" />
              <Metric label="Logo" value={logoSource ? "Set" : "Text"} tone="amber" />
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
                <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Storefront header controls</h2>
                <p className="mt-1 text-sm leading-6 text-zinc-400">Manage the customer header from one place: brand on the left, menu links in the center, and shopping actions on the right.</p>
              </div>
            </div>

            <form onSubmit={saveHeaderSettings} className="mt-4 space-y-4">
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">1. Left content</p>
                  <h3 className="mt-1 text-sm font-semibold text-white">Brand logo</h3>
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                    <div className="flex min-h-16 items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        {logoSource && headerForm.headerLogoEnabled ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={logoSource} alt={headerForm.storeName || "Store logo"} className="max-h-12 max-w-44 object-contain" />
                        ) : (
                          <span className="text-xl font-semibold tracking-wide text-white">{headerForm.storeName || "STORE"}</span>
                        )}
                        {headerForm.headerStoreNameEnabled && logoSource && headerForm.headerLogoEnabled ? <span className="truncate text-sm font-semibold text-white">{headerForm.storeName || "Store name"}</span> : null}
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-zinc-500">{selectedLogo ? selectedLogo.name : "Preview keeps the full logo visible without cropping."}</p>
                  </div>
                  <div className="mt-3 space-y-3">
                    <Input label="Store name (optional)" helper="Use only if the client wants text beside the logo. Logo-only headers are fully supported." value={headerForm.storeName} onChange={(value) => setHeaderForm((current) => ({ ...current, storeName: value }))} />
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-zinc-300">Select logo from computer</span>
                      <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={(event) => chooseLogoFile(event.target.files?.[0] ?? null)} className="block w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-zinc-950" />
                      <span className="mt-1 block text-xs leading-5 text-zinc-500">JPG, PNG, or WEBP. The image uploads when you save.</span>
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Checkbox label="Show logo" checked={headerForm.headerLogoEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerLogoEnabled: value }))} />
                    <Checkbox label="Show optional name" checked={headerForm.headerStoreNameEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerStoreNameEnabled: value }))} />
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">2. Center content</p>
                  <h3 className="mt-1 text-sm font-semibold text-white">Create nav item</h3>
                  <p className="mt-2 text-xs leading-5 text-zinc-500">Menu links should point to real content: collections like Kids and Sale, category pages, products, CMS pages, or a custom URL.</p>
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                    <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Current menu</p>
                    <p className="mt-1 text-2xl font-semibold text-white">{activeHeaderCount}</p>
                    <p className="text-xs text-zinc-500">active header links</p>
                  </div>
                  <a href="#create-nav-item" className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
                    Add menu link
                  </a>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">3. Right content</p>
                  <h3 className="mt-1 text-sm font-semibold text-white">Customer action icons</h3>
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                    <div className="flex items-center gap-2">
                      {headerForm.headerSearchEnabled ? <HeaderIconPreview label="Search" icon="search" /> : null}
                      {headerForm.headerAccountEnabled ? <HeaderIconPreview label="Account" icon="account" /> : null}
                      {headerForm.headerWishlistEnabled ? <HeaderIconPreview label="Wishlist" icon="heart" count={0} /> : null}
                      {headerForm.headerCartEnabled ? <HeaderIconPreview label={headerForm.headerCartLabel || "Basket"} icon="basket" count={0} /> : null}
                    </div>
                    <p className="mt-3 text-xs text-zinc-500">Storefront uses clean icons with small count badges for wishlist and basket.</p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Checkbox label="Search" checked={headerForm.headerSearchEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerSearchEnabled: value }))} />
                    <Checkbox label="Account" checked={headerForm.headerAccountEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerAccountEnabled: value }))} />
                    <Checkbox label="Wishlist" checked={headerForm.headerWishlistEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerWishlistEnabled: value }))} />
                    <Checkbox label="Basket" checked={headerForm.headerCartEnabled} onChange={(value) => setHeaderForm((current) => ({ ...current, headerCartEnabled: value }))} />
                  </div>
                  <div className="mt-3">
                    <Input label="Basket label" value={headerForm.headerCartLabel} onChange={(value) => setHeaderForm((current) => ({ ...current, headerCartLabel: value }))} />
                  </div>
                </div>
              </div>
              <button disabled={isSaving} className="h-11 w-full rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 sm:w-auto">{isSaving ? "Saving..." : "Save header settings"}</button>
            </form>
          </section>

          <section id="create-nav-item" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 2</p>
            <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Create nav item</h2>
            <form onSubmit={createItem} className="mt-4 space-y-4">
              <NavigationFields
                form={form}
                categories={categories}
                collections={collections}
                products={products}
                pages={pages}
                parentOptions={parentOptions}
                onChange={(field, value) => setForm((current) => ({ ...current, [field]: value }))}
              />
              <button disabled={isSaving} className="h-11 w-full rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 sm:w-auto">{isSaving ? "Saving..." : "Create nav item"}</button>
            </form>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="grid gap-3 border-b border-zinc-800 bg-zinc-900/70 p-4 sm:grid-cols-[1fr_180px]">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search navigation" className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500" />
              <select value={location} onChange={(event) => setLocation(event.target.value as NavigationLocation | "")} className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none focus:border-emerald-500">
                <option value="">All locations</option>
                {locations.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div className="hidden overflow-x-auto xl:block">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Label</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Link</th>
                    <th className="px-4 py-3">Parent</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500">Loading navigation...</td></tr> : null}
                  {!isLoading && items.length ? items.map((item) => (
                    <tr key={item._id} className="align-top">
                      {editingId === item._id ? (
                        <td colSpan={6} className="px-4 py-4">
                          <form onSubmit={saveItem} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
                            <NavigationFields
                              form={editForm}
                              categories={categories}
                              collections={collections}
                              products={products}
                              pages={pages}
                              parentOptions={parentOptions}
                              onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))}
                            />
                            <div className="grid gap-2 sm:flex">
                              <button disabled={isSaving} className="h-10 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-500">Save</button>
                              <button type="button" onClick={() => setEditingId("")} className="h-10 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300">Cancel</button>
                            </div>
                          </form>
                        </td>
                      ) : (
                        <>
                          <td className="px-4 py-4 font-semibold text-white">{item.label}<p className="mt-1 text-xs text-zinc-500">Sort {item.sortOrder}</p></td>
                          <td className="px-4 py-4 capitalize text-zinc-300">{item.location}</td>
                          <td className="px-4 py-4 text-zinc-300"><p>{linkTypeLabels[item.linkType]}</p><p className="mt-1 text-zinc-500">{item.linkType === "dropdown" ? "Dropdown only" : item.linkValue}</p></td>
                          <td className="px-4 py-4 text-zinc-500">{items.find((parent) => parent._id === item.parentId)?.label ?? "Top level"}</td>
                          <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${item.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-500"}`}>{item.isActive ? "Active" : "Inactive"}</span></td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => void toggleStatus(item)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300">{item.isActive ? "Deactivate" : "Activate"}</button>
                              <button type="button" onClick={() => { setEditingId(item._id); setEditForm(formFromItem(item)); }} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300">Edit</button>
                              <button type="button" onClick={() => void deleteItem(item)} className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300">Delete</button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  )) : null}
                  {!isLoading && !items.length ? <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500">No navigation items found.</td></tr> : null}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-zinc-800 xl:hidden">
              {isLoading ? <div className="p-8 text-center text-sm font-semibold text-zinc-500">Loading navigation...</div> : null}
              {!isLoading && items.length ? items.map((item) => (
                <article key={item._id} className="p-4 sm:p-5">
                  {editingId === item._id ? (
                    <form onSubmit={saveItem} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4">
                      <NavigationFields
                        form={editForm}
                        categories={categories}
                        collections={collections}
                        products={products}
                        pages={pages}
                        parentOptions={parentOptions}
                        onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))}
                      />
                      <div className="grid gap-2 sm:flex">
                        <button disabled={isSaving} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-500">Save</button>
                        <button type="button" onClick={() => setEditingId("")} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${item.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-500"}`}>{item.isActive ? "Active" : "Inactive"}</span>
                            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold capitalize text-zinc-400">{locationLabels[item.location]}</span>
                          </div>
                          <h3 className="mt-2 break-words font-admin-heading text-base font-semibold text-white">{item.label}</h3>
                          <p className="mt-1 font-admin-mono text-xs text-zinc-500">Sort {item.sortOrder}</p>
                        </div>
                      </div>

                      <dl className="mt-4 grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Destination</dt>
                          <dd className="mt-1 text-zinc-300">{linkTypeLabels[item.linkType]}</dd>
                          <dd className="mt-1 break-all text-xs text-zinc-500">{item.linkType === "dropdown" ? "Dropdown only" : item.linkValue}</dd>
                        </div>
                        <div>
                          <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Parent</dt>
                          <dd className="mt-1 text-zinc-300">{items.find((parent) => parent._id === item.parentId)?.label ?? "Top level"}</dd>
                        </div>
                      </dl>

                      <div className="mt-4 grid gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => void toggleStatus(item)} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300">{item.isActive ? "Deactivate" : "Activate"}</button>
                        <button type="button" onClick={() => { setEditingId(item._id); setEditForm(formFromItem(item)); }} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300">Edit</button>
                        <button type="button" onClick={() => void deleteItem(item)} className="h-10 rounded-xl border border-red-500/30 bg-red-500/10 px-3 text-sm font-semibold text-red-300">Delete</button>
                      </div>
                    </>
                  )}
                </article>
              )) : null}
              {!isLoading && !items.length ? <div className="p-8 text-center text-sm font-semibold text-zinc-500">No navigation items found.</div> : null}
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function NavigationFields({
  form,
  categories,
  collections,
  products,
  pages,
  parentOptions,
  onChange
}: {
  form: NavigationForm;
  categories: Category[];
  collections: Collection[];
  products: Product[];
  pages: CmsPage[];
  parentOptions: NavigationItem[];
  onChange: (field: keyof NavigationForm, value: string | boolean) => void;
}) {
  const destinationChoice = destinationChoiceFromForm(form);
  const compatibleParentOptions = parentOptions.filter((item) => item.location === form.location);

  const chooseDestination = (choice: DestinationChoice) => {
    if (choice === "dropdown") {
      onChange("linkType", "dropdown");
      onChange("linkValue", "#");
      onChange("opensInNewTab", false);
      return;
    }

    if (choice === "system") {
      onChange("linkType", "custom");
      onChange("linkValue", form.linkValue && systemPages.some((page) => page.value === form.linkValue) ? form.linkValue : "/");
      return;
    }

    onChange("linkType", choice);
    onChange("linkValue", "");
  };

  const chooseSystemPage = (value: string) => {
    const selectedPage = systemPages.find((page) => page.value === value);
    onChange("linkType", "custom");
    onChange("linkValue", value);
    if (selectedPage && !form.label) onChange("label", selectedPage.label);
  };

  const chooseSlugOption = (fieldType: Exclude<NavigationLinkType, "dropdown" | "custom">, value: string, label?: string) => {
    onChange("linkType", fieldType);
    onChange("linkValue", value);
    if (label && !form.label) onChange("label", label);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-zinc-950 shadow-sm">1</div>
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Menu text and placement</h3>
            <p className="mt-1 text-sm text-zinc-500">Name the menu item and choose where customers will see it.</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_220px_160px]">
              <Input label="Menu text" helper="Example: Home, Women, Shoes, Sale" value={form.label} onChange={(value) => onChange("label", value)} />
              <SelectInput label="Show this menu in" value={form.location} options={locations} labels={locationLabels} onChange={(value) => onChange("location", value)} />
              <Input label="Position" helper="Lower number shows first." type="number" value={form.sortOrder} onChange={(value) => onChange("sortOrder", value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-zinc-950 shadow-sm">2</div>
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">What should happen when customers click it?</h3>
            <p className="mt-1 text-sm text-zinc-500">Choose from real CMS content. This avoids hardcoded routes and keeps the store flexible for every fashion client.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {destinationChoices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => chooseDestination(choice)}
                  className={`min-h-11 rounded-2xl border px-3 py-2 text-left text-sm font-semibold transition ${
                    destinationChoice === choice
                      ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  {destinationChoiceLabels[choice]}
                </button>
              ))}
            </div>

            <div className="mt-4">
              {destinationChoice === "dropdown" ? (
                <div className="rounded-3xl border border-dashed border-zinc-700 bg-zinc-950 px-4 py-4 text-sm leading-6 text-zinc-400">
                  This menu item will act as a heading only. Add child links under it in Step 3, for example Kids to Girls, Boys, Shoes.
                </div>
              ) : null}

              {destinationChoice === "system" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-zinc-300">Choose built-in store page</span>
                  <select value={systemPages.some((page) => page.value === form.linkValue) ? form.linkValue : "/"} onChange={(event) => chooseSystemPage(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500">
                    {systemPages.map((page) => <option key={page.value} value={page.value}>{page.label}</option>)}
                  </select>
                  <span className="mt-1 block text-xs leading-5 text-zinc-500">Best for Home, Products, Cart, Wishlist, Account, and Contact.</span>
                </label>
              ) : null}

              {form.linkType === "collection" ? (
                <Picker
                  label="Choose collection"
                  value={form.linkValue}
                  emptyLabel="Select collection"
                  helper={collections.length ? destinationHelp.collection : "Create collections first from Content -> Collections."}
                  options={collections.map((collection) => ({ label: collection.name, value: collection.slug }))}
                  onChange={(value, label) => chooseSlugOption("collection", value, label)}
                />
              ) : null}

              {form.linkType === "category" ? (
                <Picker
                  label="Choose category"
                  value={form.linkValue}
                  emptyLabel="Select category"
                  helper={categories.length ? destinationHelp.category : "Create categories first from Commerce -> Categories."}
                  options={categories.map((category) => ({ label: category.name, value: category.slug }))}
                  onChange={(value, label) => chooseSlugOption("category", value, label)}
                />
              ) : null}

              {form.linkType === "product" ? (
                <Picker
                  label="Choose product"
                  value={form.linkValue}
                  emptyLabel="Select product"
                  helper={products.length ? destinationHelp.product : "Create products first from Commerce -> Products."}
                  options={products.map((product) => ({ label: product.name, value: product.slug }))}
                  onChange={(value, label) => chooseSlugOption("product", value, label)}
                />
              ) : null}

              {form.linkType === "page" ? (
                <Picker
                  label="Choose CMS page"
                  value={form.linkValue}
                  emptyLabel="Select page"
                  helper={pages.length ? destinationHelp.page : "Create and publish CMS pages first from Content -> Pages."}
                  options={pages.map((page) => ({ label: page.title, value: page.slug }))}
                  onChange={(value, label) => chooseSlugOption("page", value, label)}
                />
              ) : null}

              {destinationChoice === "custom" ? (
                <Input label="Custom URL" helper={destinationHelp.custom} value={form.linkValue} onChange={(value) => onChange("linkValue", value)} />
              ) : null}
            </div>

            <div className="mt-4 rounded-3xl border border-zinc-800 bg-zinc-950 px-4 py-3">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Preview</p>
              <p className="mt-1 text-sm font-semibold text-white">{form.label || "This menu item"} will open: {storefrontPathFromForm(form)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-zinc-950 shadow-sm">3</div>
          <div className="w-full">
            <h3 className="text-sm font-semibold text-white">Dropdown and visibility</h3>
            <p className="mt-1 text-sm text-zinc-500">Keep it top level, or place it under another menu item to make a dropdown.</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto]">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-zinc-300">Put under another menu</span>
                <select value={form.parentId} onChange={(event) => onChange("parentId", event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500">
                  <option value="">No, show as main menu item</option>
                  {compatibleParentOptions.map((item) => <option key={item._id} value={item._id}>{item.label}</option>)}
                </select>
                <span className="mt-1 block text-xs leading-5 text-zinc-500">Example: put Kids Shoes under Kids.</span>
              </label>
              <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
                <Checkbox label="Show on store" checked={form.isActive} onChange={(value) => onChange("isActive", value)} />
                <Checkbox label="Open in new tab" checked={form.opensInNewTab} onChange={(value) => onChange("opensInNewTab", value)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HeaderIconPreview({ label, icon, count }: { label: string; icon: "search" | "account" | "heart" | "basket"; count?: number }) {
  return (
    <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-100" title={label} aria-label={label}>
      <HeaderActionIcon icon={icon} />
      {typeof count === "number" ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-zinc-950">{count}</span> : null}
    </div>
  );
}

function HeaderActionIcon({ icon }: { icon: "search" | "account" | "heart" | "basket" }) {
  if (icon === "search") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
  }

  if (icon === "account") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    );
  }

  if (icon === "heart") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8a3 3 0 0 1 6 0" />
    </svg>
  );
}

function Input({ label, value, onChange, type = "text", helper }: { label: string; value: string; onChange: (value: string) => void; type?: string; helper?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500" />
      {helper ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span> : null}
    </label>
  );
}

function Picker({
  label,
  value,
  emptyLabel,
  helper,
  options,
  onChange
}: {
  label: string;
  value: string;
  emptyLabel: string;
  helper: string;
  options: Array<{ label: string; value: string }>;
  onChange: (value: string, label?: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => {
          const selected = options.find((option) => option.value === event.target.value);
          onChange(event.target.value, selected?.label);
        }}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span>
    </label>
  );
}

function SelectInput({ label, value, options, labels, onChange }: { label: string; value: string; options: string[]; labels?: Record<string, string>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500">
        {options.map((option) => <option key={option} value={option}>{labels?.[option] ?? formatLabel(option)}</option>)}
      </select>
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </label>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "emerald" | "sky" | "amber" }) {
  const toneClass = tone === "emerald" ? "text-emerald-300" : tone === "sky" ? "text-sky-300" : "text-amber-300";
  return (
    <div className="border-b border-zinc-800 px-5 py-4 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}
