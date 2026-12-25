"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import { apiFetch } from "../lib/api";
import type { Category, CategoryDetailResponse, CategoryListResponse, CategorySummaryResponse } from "./types";
import { ask } from "../components/AskWindow";
import { discardQuestion } from "../lib/useLeaveWarning";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  sortOrder: "0",
  isActive: true,
};

type CategoryForm = typeof emptyForm;

const isValidOptionalUrl = (value: string) => {
  if (!value.trim()) return true;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const validateCategoryForm = (form: CategoryForm) => {
  const sortOrder = Number(form.sortOrder);
  if (!form.name.trim()) return "Category name is required.";
  if (!Number.isFinite(sortOrder)) return "Sort order must be a valid number.";
  if (!isValidOptionalUrl(form.image)) return "The photo link does not work. Please remove it and add the photo again.";
  return "";
};

export default function CategoriesPage() {
  const toast = useAdminToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<CategorySummaryResponse | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCategories, setTotalCategories] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editForm, setEditForm] = useState<CategoryForm>(emptyForm);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    return params.toString();
  }, [page, search]);

  const activeCategories = summary?.activeCategories ?? categories.filter((category) => category.isActive).length;
  const inactiveCategories = summary?.inactiveCategories ?? Math.max(0, totalCategories - activeCategories);
  const categoryProductCount = categories.reduce((total, category) => total + (category.productCount ?? 0), 0);

  const loadCategories = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<CategoryListResponse>(`/api/categories?${query}`);
      setCategories(response.data?.items ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalCategories(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load categories");
    } finally {
      setIsLoading(false);
    }
  };

  const loadCategorySummary = async () => {
    try {
      const response = await apiFetch<CategorySummaryResponse>("/api/categories/summary");
      setSummary(response.data ?? null);
    } catch {
      setSummary(null);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, [query]);

  useEffect(() => {
    void loadCategorySummary();
  }, []);

  const hasCreateDraft = useMemo(() => JSON.stringify(form) !== JSON.stringify(emptyForm), [form]);
  const hasEditDraft = useMemo(() => {
    if (!editingId) return false;
    const category = categories.find((item) => item._id === editingId);
    if (!category) return false;

    return (
      editForm.name !== category.name ||
      editForm.slug !== category.slug ||
      editForm.description !== category.description ||
      editForm.image !== category.image ||
      editForm.sortOrder !== String(category.sortOrder) ||
      editForm.isActive !== category.isActive
    );
  }, [categories, editForm, editingId]);

  useEffect(() => {
    if (!hasCreateDraft && !hasEditDraft) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasCreateDraft, hasEditDraft]);

  const updateForm = (field: keyof CategoryForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) {
        next.slug = slugify(value);
      }
      if (field === "slug" && typeof value === "string") {
        next.slug = slugify(value);
      }
      return next;
    });
  };

  const updateEditForm = (field: keyof CategoryForm, value: string | boolean) => {
    setEditForm((current) => ({
      ...current,
      [field]: field === "slug" && typeof value === "string" ? slugify(value) : value,
    }));
  };

  const resetCreateForm = () => {
    setForm(emptyForm);
  };

  const beginEdit = async (category: Category) => {
    if (hasEditDraft && !(await ask(discardQuestion))) return;
    setEditingId(category._id);
    setError("");
    setEditForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });
  };

  const cancelEdit = async () => {
    if (hasEditDraft && !(await ask(discardQuestion))) return;
    setEditingId("");
  };

  const createCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setError("");
    const validationError = validateCategoryForm(form);
    if (validationError) {
      toast.error(validationError);
      setIsCreating(false);
      return;
    }
    try {
      await apiFetch<CategoryDetailResponse>("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || slugify(form.name),
          description: form.description,
          image: form.image,
          sortOrder: Number(form.sortOrder),
          isActive: form.isActive,
        }),
      });
      resetCreateForm();
      toast.success("Category created successfully.");
      await loadCategories();
      await loadCategorySummary();
    } catch (createError) {
      const createMessage =
        createError instanceof Error ? createError.message : "Unable to create category";
      toast.error(createMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setIsSaving(true);
    setError("");
    const validationError = validateCategoryForm(editForm);
    if (validationError) {
      toast.error(validationError);
      setIsSaving(false);
      return;
    }
    try {
      await apiFetch<CategoryDetailResponse>(`/api/categories/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name,
          slug: editForm.slug || slugify(editForm.name),
          description: editForm.description,
          image: editForm.image,
          sortOrder: Number(editForm.sortOrder),
          isActive: editForm.isActive,
        }),
      });
      setEditingId("");
      toast.success("Category updated successfully.");
      await loadCategories();
      await loadCategorySummary();
    } catch (saveError) {
      const saveMessage =
        saveError instanceof Error ? saveError.message : "Unable to update category";
      toast.error(saveMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    if (!(await ask({ title: `Delete the category "${category.name}"?`, text: "You cannot undo this. A category that still has products cannot be deleted; move them to another category first.", yes: "Delete", danger: true }))) return;

    setDeletingId(category._id);
    setError("");
    try {
      await apiFetch(`/api/categories/${category._id}`, { method: "DELETE" });
      toast.success("Category deleted successfully.");
      if (categories.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadCategories();
      }
      await loadCategorySummary();
    } catch (deleteError) {
      const deleteMessage =
        deleteError instanceof Error ? deleteError.message : "Unable to delete category";
      toast.error(deleteMessage);
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                Catalog
              </p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Category Management
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Create and organize product categories. Well-structured categories improve
                navigation and SEO.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total categories" value={String(totalCategories)} />
            <SummaryCard label="Active" value={String(activeCategories)} />
            <SummaryCard label="Inactive" value={String(inactiveCategories)} />
            <SummaryCard label="Products in view" value={String(categoryProductCount)} />
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}
          {/* ==================== BEAUTIFUL CATEGORIES TABLE ==================== */}
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                  All Categories
                </h2>
                <p className="mt-1 text-sm text-zinc-400">Complete catalog taxonomy management</p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-[auto_minmax(0,340px)] lg:w-auto">
                <Link
                  href="#create-category"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  + Add Category
                </Link>
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search categories..."
                  className="h-11 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="overflow-x-auto [container-type:inline-size]">
              <table className="min-w-[980px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">
                      Category
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Sort order
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Products
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Status
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Updated
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-20 text-center text-zinc-400">
                        Loading categories...
                      </td>
                    </tr>
                  ) : categories.length > 0 ? (
                    categories.map((category) => (
                      <tr
                        key={category._id}
                        className="group transition-all duration-200 hover:bg-zinc-900/70"
                      >
                        {editingId === category._id ? (
                          <td
                            colSpan={6}
                            className="border-b border-zinc-700 bg-zinc-900/50 px-5 py-6"
                          >
                            <form
                              onSubmit={saveCategory}
                              className="sticky left-5 w-[calc(100cqw-2.5rem)] space-y-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5"
                            >
                              <div className="grid gap-4 lg:grid-cols-3">
                                <Input
                                  label="Category Name"
                                  value={editForm.name}
                                  onChange={(value) => updateEditForm("name", value)}
                                />
                                <Input
                                  label="Slug"
                                  value={editForm.slug}
                                  onChange={(value) => updateEditForm("slug", value)}
                                />
                                <Input
                                  label="Sort Order"
                                  value={editForm.sortOrder}
                                  onChange={(value) => updateEditForm("sortOrder", value)}
                                  type="number"
                                />
                              </div>
                              <PhotosField single label="Category photo" value={editForm.image ? [editForm.image] : []} onChange={([url = ""]) => updateEditForm("image", url)} />

                              <Textarea
                                label="Description"
                                value={editForm.description}
                                onChange={(value) => updateEditForm("description", value)}
                              />

                              <div className="flex flex-wrap items-center gap-4">
                                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
                                  <span
                                    className={`relative h-6 w-11 rounded-full p-0.5 transition ${editForm.isActive ? "bg-emerald-500" : "bg-zinc-700"}`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={editForm.isActive}
                                      onChange={(e) => updateEditForm("isActive", e.target.checked)}
                                      className="sr-only"
                                    />
                                    <span
                                      className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${editForm.isActive ? "translate-x-5" : ""}`}
                                    />
                                  </span>
                                  <span className="text-sm font-semibold text-white">Active</span>
                                </label>

                                <button
                                  type="submit"
                                  disabled={isSaving}
                                  className="h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500"
                                >
                                  {isSaving ? "Saving..." : "Save Changes"}
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEdit}
                                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          </td>
                        ) : (
                          <>
                            <td className="border-r border-zinc-800 px-5 py-5">
                              <div className="flex items-center gap-4">
                                <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900">
                                  {category.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={category.image}
                                      alt={category.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-zinc-800 text-lg font-bold text-zinc-500">
                                      {category.name.slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className="max-w-[360px] truncate font-semibold text-white"
                                    title={category.name}
                                  >
                                    {category.name}
                                  </p>
                                  <p className="mt-1 max-w-[360px] truncate font-admin-mono text-xs text-zinc-500">
                                    {category.slug}
                                  </p>
                                  {category.description ? (
                                    <p className="mt-1 line-clamp-1 max-w-[460px] text-xs leading-5 text-zinc-400">
                                      {category.description}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-emerald-400">
                              {category.sortOrder}
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center">
                              <span className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold ${category.productCount ? "border-sky-500/50 bg-sky-500/10 text-sky-300" : "border-zinc-700 bg-zinc-900 text-zinc-400"}`}>
                                {category.productCount ?? 0} products
                              </span>
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center">
                              <span
                                className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold ${
                                  category.isActive
                                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                                    : "border-red-500/50 bg-red-500/10 text-red-400"
                                }`}
                              >
                                {category.isActive ? "ACTIVE" : "INACTIVE"}
                              </span>
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center text-zinc-400">
                              {new Date(category.updatedAt).toLocaleDateString("en-PK", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </td>
                            <td className="px-5 py-5">
                              <div className="flex flex-wrap justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => beginEdit(category)}
                                  className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                                >
                                  Edit
                                </button>
                                <Link
                                  href={`/categories/${category._id}/size-chart`}
                                  className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                                >
                                  {category.hasSizeChart ? "Size chart" : "Add size chart"}
                                </Link>
                                <button
                                  type="button"
                                  disabled={deletingId === category._id}
                                  onClick={() => void deleteCategory(category)}
                                  className="inline-flex h-10 items-center rounded-xl border border-red-500/50 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:border-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {deletingId === category._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-8 py-24 text-center text-zinc-400">
                        No categories found. Try a different search or create a new category below.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {categories.length} of {totalCategories}{" "}
                categories
              </p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
          {/* ==================== PROFESSIONAL CREATE CATEGORY FORM ==================== */}
          <section
            id="create-category"
            className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6 xl:p-8"
          >
            <div className="mb-8">
              <h2 className="font-admin-heading text-2xl font-semibold text-white sm:text-3xl">
                Create New Category
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Add category details. You can assign products to categories later from the Product
                Management page.
              </p>
            </div>

            <form className="space-y-10" onSubmit={createCategory}>
              {/* Basic Information */}
              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Basic Information
                </p>
                <div className="grid gap-6 lg:grid-cols-2">
                  <Input
                    label="Category Name"
                    value={form.name}
                    onChange={(value) => updateForm("name", value)}
                  />
                  <Input
                    label="Slug"
                    value={form.slug}
                    onChange={(value) => updateForm("slug", value)}
                  />
                </div>
                <div className="grid gap-6 mt-6 lg:grid-cols-3">
                  <Input
                    label="Sort Order"
                    value={form.sortOrder}
                    onChange={(value) => updateForm("sortOrder", value)}
                    type="number"
                  />
                </div>
                <div className="mt-6"><PhotosField single label="Category photo" value={form.image ? [form.image] : []} onChange={([url = ""]) => updateForm("image", url)} /></div>
              </div>

              {/* Description */}
              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Description
                </p>
                <Textarea
                  label="Category Description"
                  value={form.description}
                  onChange={(value) => updateForm("description", value)}
                />
              </div>

              {/* Visibility */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-6">
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Visibility
                </p>
                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <span
                    className={`relative h-6 w-11 rounded-full p-0.5 transition ${form.isActive ? "bg-emerald-500" : "bg-zinc-700"}`}
                  >
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => updateForm("isActive", e.target.checked)}
                      className="sr-only"
                    />
                    <span
                      className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${form.isActive ? "translate-x-5" : ""}`}
                    />
                  </span>
                  <div>
                    <p className="font-medium text-white">Active Category</p>
                    <p className="text-sm text-zinc-400">
                      Category will be visible to customers in the store
                    </p>
                  </div>
                </label>
              </div>

              {/* Submit */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="h-12 w-full rounded-xl bg-emerald-500 px-8 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500 sm:w-auto"
                >
                  {isCreating ? "Creating Category..." : "Create Category"}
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
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={5}
        className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
