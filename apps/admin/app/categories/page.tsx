// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import type { Category, CategoryDetailResponse, CategoryListResponse } from "./types";

// const slugify = (value: string) =>
//   value
//     .toLowerCase()
//     .trim()
//     .replace(/[^a-z0-9]+/g, "-")
//     .replace(/^-+|-+$/g, "");

// const emptyForm = {
//   name: "",
//   slug: "",
//   description: "",
//   image: "",
//   sortOrder: "0",
//   isActive: true
// };

// type CategoryForm = typeof emptyForm;

// export default function CategoriesPage() {
//   const [categories, setCategories] = useState<Category[]>([]);
//   const [search, setSearch] = useState("");
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalCategories, setTotalCategories] = useState(0);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isCreating, setIsCreating] = useState(false);
//   const [isSaving, setIsSaving] = useState(false);
//   const [deletingId, setDeletingId] = useState("");
//   const [editingId, setEditingId] = useState("");
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [form, setForm] = useState<CategoryForm>(emptyForm);
//   const [editForm, setEditForm] = useState<CategoryForm>(emptyForm);

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: "10" });
//     if (search.trim()) params.set("search", search.trim());
//     return params.toString();
//   }, [page, search]);

//   const activeCategories = categories.filter((category) => category.isActive).length;
//   const inactiveCategories = categories.length - activeCategories;

//   const loadCategories = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<CategoryListResponse>(`/api/categories?${query}`);
//       setCategories(response.data?.items ?? []);
//       setTotalPages(response.data?.pagination.totalPages || 1);
//       setTotalCategories(response.data?.pagination.total ?? 0);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load categories");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadCategories();
//   }, [query]);

//   const updateForm = (field: keyof CategoryForm, value: string | boolean) => {
//     setForm((current) => {
//       const next = { ...current, [field]: value };
//       if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
//       if (field === "slug" && typeof value === "string") next.slug = slugify(value);
//       return next;
//     });
//   };

//   const updateEditForm = (field: keyof CategoryForm, value: string | boolean) => {
//     setEditForm((current) => ({
//       ...current,
//       [field]: field === "slug" && typeof value === "string" ? slugify(value) : value
//     }));
//   };

//   const resetCreateForm = () => {
//     setForm(emptyForm);
//   };

//   const beginEdit = (category: Category) => {
//     setEditingId(category._id);
//     setMessage("");
//     setError("");
//     setEditForm({
//       name: category.name,
//       slug: category.slug,
//       description: category.description,
//       image: category.image,
//       sortOrder: String(category.sortOrder),
//       isActive: category.isActive
//     });
//   };

//   const createCategory = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsCreating(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<CategoryDetailResponse>("/api/categories", {
//         method: "POST",
//         body: JSON.stringify({
//           name: form.name,
//           slug: form.slug || slugify(form.name),
//           description: form.description,
//           image: form.image,
//           sortOrder: Number(form.sortOrder),
//           isActive: form.isActive
//         })
//       });
//       resetCreateForm();
//       setMessage("Category created successfully.");
//       await loadCategories();
//     } catch (createError) {
//       setError(createError instanceof Error ? createError.message : "Unable to create category");
//     } finally {
//       setIsCreating(false);
//     }
//   };

//   const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     if (!editingId) return;

//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<CategoryDetailResponse>(`/api/categories/${editingId}`, {
//         method: "PATCH",
//         body: JSON.stringify({
//           name: editForm.name,
//           slug: editForm.slug || slugify(editForm.name),
//           description: editForm.description,
//           image: editForm.image,
//           sortOrder: Number(editForm.sortOrder),
//           isActive: editForm.isActive
//         })
//       });
//       setEditingId("");
//       setMessage("Category updated successfully.");
//       await loadCategories();
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to update category");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const deleteCategory = async (category: Category) => {
//     const confirmed = window.confirm(`Delete category "${category.name}"?`);
//     if (!confirmed) return;

//     setDeletingId(category._id);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch(`/api/categories/${category._id}`, { method: "DELETE" });
//       setMessage("Category deleted successfully.");
//       if (categories.length === 1 && page > 1) {
//         setPage((value) => Math.max(1, value - 1));
//       } else {
//         await loadCategories();
//       }
//     } catch (deleteError) {
//       setError(deleteError instanceof Error ? deleteError.message : "Unable to delete category");
//     } finally {
//       setDeletingId("");
//     }
//   };

//   const handleSearch = (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setPage(1);
//     void loadCategories();
//   };

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <p className="text-sm font-semibold uppercase text-slate-500">Categories</p>
//               <h1 className="mt-1 text-2xl font-semibold text-slate-950">Category Management</h1>
//               <p className="mt-1 text-sm text-slate-500">Create and organize product categories used by the catalog.</p>
//             </div>
//             <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
//               Back to dashboard
//             </Link>
//           </section>

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <SummaryCard label="Total categories" value={String(totalCategories)} />
//             <SummaryCard label="Visible on page" value={String(categories.length)} />
//             <SummaryCard label="Active on page" value={String(activeCategories)} />
//             <SummaryCard label="Inactive on page" value={String(inactiveCategories)} />
//           </section>

//           <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//             <div className="flex flex-col gap-1">
//               <h2 className="text-lg font-semibold text-slate-950">Create category</h2>
//               <p className="text-sm text-slate-500">Add the category first, then assign products to it from product management.</p>
//             </div>
//             <form className="mt-5 space-y-4" onSubmit={createCategory}>
//               <div className="grid gap-3 lg:grid-cols-4">
//                 <Input label="Category name" value={form.name} onChange={(value) => updateForm("name", value)} />
//                 <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", value)} />
//                 <Input label="Sort order" value={form.sortOrder} onChange={(value) => updateForm("sortOrder", value)} type="number" />
//                 <Input label="Image URL" value={form.image} onChange={(value) => updateForm("image", value)} />
//               </div>
//               <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
//               <div className="flex flex-wrap items-center gap-3">
//                 <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                   <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                   Active
//                 </label>
//                 <button type="submit" disabled={isCreating} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                   {isCreating ? "Creating..." : "Create category"}
//                 </button>
//               </div>
//             </form>
//           </section>

//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

//           <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
//             <form className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_auto]" onSubmit={handleSearch}>
//               <div>
//                 <h2 className="text-lg font-semibold text-slate-950">Categories</h2>
//                 <p className="mt-1 text-sm text-slate-500">Manage names, slugs, sort order, visibility, and category media.</p>
//               </div>
//               <div className="flex flex-col gap-2 sm:flex-row">
//                 <input
//                   value={search}
//                   onChange={(event) => setSearch(event.target.value)}
//                   placeholder="Search name, slug, description"
//                   className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:w-72"
//                 />
//                 <button type="submit" className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800">
//                   Search
//                 </button>
//               </div>
//             </form>

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-left text-sm">
//                 <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Category</th>
//                     <th className="px-4 py-3 font-semibold">Sort</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                     <th className="px-4 py-3 font-semibold">Updated</th>
//                     <th className="px-4 py-3 font-semibold">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
//                         Loading categories...
//                       </td>
//                     </tr>
//                   ) : categories.length ? (
//                     categories.map((category) => (
//                       <tr key={category._id} className="align-top hover:bg-slate-50">
//                         {editingId === category._id ? (
//                           <td className="px-4 py-4" colSpan={5}>
//                             <form className="space-y-4" onSubmit={saveCategory}>
//                               <div className="grid gap-3 lg:grid-cols-4">
//                                 <Input label="Category name" value={editForm.name} onChange={(value) => updateEditForm("name", value)} />
//                                 <Input label="Slug" value={editForm.slug} onChange={(value) => updateEditForm("slug", value)} />
//                                 <Input label="Sort order" value={editForm.sortOrder} onChange={(value) => updateEditForm("sortOrder", value)} type="number" />
//                                 <Input label="Image URL" value={editForm.image} onChange={(value) => updateEditForm("image", value)} />
//                               </div>
//                               <Textarea label="Description" value={editForm.description} onChange={(value) => updateEditForm("description", value)} />
//                               <div className="flex flex-wrap items-center gap-3">
//                                 <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                                   <input type="checkbox" checked={editForm.isActive} onChange={(event) => updateEditForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                                   Active
//                                 </label>
//                                 <button type="submit" disabled={isSaving} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                                   {isSaving ? "Saving..." : "Save category"}
//                                 </button>
//                                 <button type="button" onClick={() => setEditingId("")} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                                   Cancel
//                                 </button>
//                               </div>
//                             </form>
//                           </td>
//                         ) : (
//                           <>
//                             <td className="px-4 py-4">
//                               <div className="flex items-start gap-3">
//                                 <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500">
//                                   {category.image ? (
//                                     // eslint-disable-next-line @next/next/no-img-element
//                                     <img src={category.image} alt={category.name} className="h-full w-full object-cover" />
//                                   ) : (
//                                     category.name.slice(0, 2).toUpperCase()
//                                   )}
//                                 </div>
//                                 <div>
//                                   <p className="font-semibold text-slate-950">{category.name}</p>
//                                   <p className="mt-1 text-slate-500">{category.slug}</p>
//                                   <p className="mt-1 max-w-xl text-sm leading-5 text-slate-500">{category.description || "No description"}</p>
//                                 </div>
//                               </div>
//                             </td>
//                             <td className="px-4 py-4 font-medium text-slate-700">{category.sortOrder}</td>
//                             <td className="px-4 py-4">
//                               <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${category.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
//                                 {category.isActive ? "Active" : "Inactive"}
//                               </span>
//                             </td>
//                             <td className="px-4 py-4 text-slate-500">{new Date(category.updatedAt).toLocaleDateString()}</td>
//                             <td className="px-4 py-4">
//                               <div className="flex flex-wrap gap-2">
//                                 <button type="button" onClick={() => beginEdit(category)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                                   Edit
//                                 </button>
//                                 <button
//                                   type="button"
//                                   disabled={deletingId === category._id}
//                                   onClick={() => void deleteCategory(category)}
//                                   className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
//                                 >
//                                   {deletingId === category._id ? "Deleting..." : "Delete"}
//                                 </button>
//                               </div>
//                             </td>
//                           </>
//                         )}
//                       </tr>
//                     ))
//                   ) : (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
//                         No categories found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
//               <p className="text-sm text-slate-500">
//                 Page {page} of {totalPages}
//               </p>
//               <div className="flex gap-2">
//                 <button
//                   type="button"
//                   disabled={page <= 1}
//                   onClick={() => setPage((value) => Math.max(1, value - 1))}
//                   className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
//                   Previous
//                 </button>
//                 <button
//                   type="button"
//                   disabled={page >= totalPages}
//                   onClick={() => setPage((value) => value + 1)}
//                   className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
//                   Next
//                 </button>
//               </div>
//             </div>
//           </section>
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function SummaryCard({ label, value }: { label: string; value: string }) {
//   return (
//     <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
//     </article>
//   );
// }

// function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <input
//         type={type}
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }

// function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <textarea
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         rows={3}
//         className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }


// above original --// 

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Category, CategoryDetailResponse, CategoryListResponse } from "./types";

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
  isActive: true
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
  if (!isValidOptionalUrl(form.image)) return "Image URL must be a valid URL.";
  return "";
};

export default function CategoriesPage() {
  const toast = useAdminToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCategories, setTotalCategories] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editForm, setEditForm] = useState<CategoryForm>(emptyForm);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    return params.toString();
  }, [page, search]);

  const activeCategories = categories.filter((category) => category.isActive).length;
  const inactiveCategories = categories.length - activeCategories;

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

  useEffect(() => {
    void loadCategories();
  }, [query]);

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
      [field]: field === "slug" && typeof value === "string" ? slugify(value) : value
    }));
  };

  const resetCreateForm = () => {
    setForm(emptyForm);
  };

  const beginEdit = (category: Category) => {
    setEditingId(category._id);
    setMessage("");
    setError("");
    setEditForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      sortOrder: String(category.sortOrder),
      isActive: category.isActive
    });
  };

  const createCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setMessage("");
    setError("");
    const validationError = validateCategoryForm(form);
    if (validationError) {
      setError(validationError);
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
          isActive: form.isActive
        })
      });
      resetCreateForm();
      setMessage("Category created successfully.");
      toast.success("Category created successfully.");
      await loadCategories();
    } catch (createError) {
      const createMessage = createError instanceof Error ? createError.message : "Unable to create category";
      setError(createMessage);
      toast.error(createMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setIsSaving(true);
    setMessage("");
    setError("");
    const validationError = validateCategoryForm(editForm);
    if (validationError) {
      setError(validationError);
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
          isActive: editForm.isActive
        })
      });
      setEditingId("");
      setMessage("Category updated successfully.");
      toast.success("Category updated successfully.");
      await loadCategories();
    } catch (saveError) {
      const saveMessage = saveError instanceof Error ? saveError.message : "Unable to update category";
      setError(saveMessage);
      toast.error(saveMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    const confirmed = window.confirm(`Delete category "${category.name}"?`);
    if (!confirmed) return;

    setDeletingId(category._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/categories/${category._id}`, { method: "DELETE" });
      setMessage("Category deleted successfully.");
      toast.success("Category deleted successfully.");
      if (categories.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadCategories();
      }
    } catch (deleteError) {
      const deleteMessage = deleteError instanceof Error ? deleteError.message : "Unable to delete category";
      setError(deleteMessage);
      toast.error(deleteMessage);
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Catalog</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Category Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Create and organize product categories. Well-structured categories improve navigation and SEO.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-11 w-fit items-center border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total categories" value={String(totalCategories)} />
            <SummaryCard label="Active" value={String(activeCategories)} />
            <SummaryCard label="Inactive" value={String(inactiveCategories)} />
            <SummaryCard label="Visible on page" value={String(categories.length)} />
          </section>

          {/* Messages */}
          {message && (
            <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-emerald-400">
              {message}
            </div>
          )}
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
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">All Categories</h2>
                <p className="mt-1 text-sm text-zinc-400">Complete catalog taxonomy management</p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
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
                  className="h-11 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 lg:w-[340px]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[980px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Category</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Sort order</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Updated</th>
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
                      <tr key={category._id} className="group transition-all duration-200 hover:bg-zinc-900/70">
                        {editingId === category._id ? (
                          <td colSpan={5} className="border-b border-zinc-700 bg-zinc-900/50 px-5 py-6">
                            <form onSubmit={saveCategory} className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                              <div className="grid gap-4 lg:grid-cols-4">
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
                                <Input
                                  label="Image URL"
                                  value={editForm.image}
                                  onChange={(value) => updateEditForm("image", value)}
                                />
                              </div>

                              <Textarea
                                label="Description"
                                value={editForm.description}
                                onChange={(value) => updateEditForm("description", value)}
                              />

                              <div className="flex flex-wrap items-center gap-4">
                                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
                                  <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${editForm.isActive ? "bg-emerald-500" : "bg-zinc-700"}`}>
                                    <input
                                      type="checkbox"
                                      checked={editForm.isActive}
                                      onChange={(e) => updateEditForm("isActive", e.target.checked)}
                                      className="sr-only"
                                    />
                                    <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${editForm.isActive ? "translate-x-5" : ""}`} />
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
                                  onClick={() => setEditingId("")}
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
                                  <p className="max-w-[360px] truncate font-semibold text-white" title={category.name}>{category.name}</p>
                                  <p className="mt-1 max-w-[360px] truncate font-admin-mono text-xs text-zinc-500">{category.slug}</p>
                                  {category.description ? (
                                    <p className="mt-1 line-clamp-1 max-w-[460px] text-xs leading-5 text-zinc-400">{category.description}</p>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-emerald-400">
                              {category.sortOrder}
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center">
                              <span className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold ${category.isActive
                                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                                : "border-red-500/50 bg-red-500/10 text-red-400"
                                }`}>
                                {category.isActive ? "ACTIVE" : "INACTIVE"}
                              </span>
                            </td>
                            <td className="border-r border-zinc-800 px-5 py-5 text-center text-zinc-400">
                              {new Date(category.updatedAt).toLocaleDateString('en-PK', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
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
                      <td colSpan={5} className="px-8 py-24 text-center text-zinc-400">
                        No categories found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {categories.length} of {totalCategories} categories
              </p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
          {/* ==================== PROFESSIONAL CREATE CATEGORY FORM ==================== */}
          <section id="create-category" className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6 xl:p-8">
            <div className="mb-8">
              <h2 className="font-admin-heading text-2xl font-semibold text-white sm:text-3xl">Create New Category</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Add category details. You can assign products to categories later from the Product Management page.
              </p>
            </div>

            <form className="space-y-10" onSubmit={createCategory}>
              {/* Basic Information */}
              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Basic Information</p>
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
                  <Input
                    label="Image URL"
                    value={form.image}
                    onChange={(value) => updateForm("image", value)}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Description</p>
                <Textarea
                  label="Category Description"
                  value={form.description}
                  onChange={(value) => updateForm("description", value)}
                />
              </div>

              {/* Visibility */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-6">
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Visibility</p>
                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${form.isActive ? "bg-emerald-500" : "bg-zinc-700"}`}>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => updateForm("isActive", e.target.checked)}
                      className="sr-only"
                    />
                    <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${form.isActive ? "translate-x-5" : ""}`} />
                  </span>
                  <div>
                    <p className="font-medium text-white">Active Category</p>
                    <p className="text-sm text-zinc-400">Category will be visible to customers in the store</p>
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
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text"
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
  onChange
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

