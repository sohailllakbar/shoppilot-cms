"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import { apiFetch } from "../lib/api";
import type { CmsPage, PageDetailResponse, PageListResponse, PageStatus } from "./types";
import { ask } from "../components/AskWindow";

const statusOptions: PageStatus[] = ["draft", "published", "archived"];

const statusStyles: Record<PageStatus, string> = {
  draft: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  published: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  archived: "border-zinc-700 bg-zinc-900 text-zinc-500"
};

const emptyForm = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featuredImage: "",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  ogImage: "",
  status: "draft" as PageStatus,
  isFeatured: false,
  sortOrder: "0"
};

type PageForm = typeof emptyForm;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const splitKeywords = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const formatDate = (value: string | null) => {
  if (!value) return "Not published";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};
const formFromPage = (page: CmsPage): PageForm => ({
  title: page.title,
  slug: page.slug,
  excerpt: page.excerpt,
  content: page.content,
  featuredImage: page.featuredImage,
  metaTitle: page.metaTitle,
  metaDescription: page.metaDescription,
  metaKeywords: page.metaKeywords.join(", "),
  ogImage: page.ogImage,
  status: page.status,
  isFeatured: page.isFeatured,
  sortOrder: String(page.sortOrder)
});
const payloadFromForm = (form: PageForm) => ({
  title: form.title.trim(),
  slug: slugify(form.slug || form.title),
  excerpt: form.excerpt.trim(),
  content: form.content.trim(),
  featuredImage: form.featuredImage.trim(),
  metaTitle: form.metaTitle.trim(),
  metaDescription: form.metaDescription.trim(),
  metaKeywords: splitKeywords(form.metaKeywords),
  ogImage: form.ogImage.trim(),
  status: form.status,
  isFeatured: form.isFeatured,
  sortOrder: Number.isFinite(Number(form.sortOrder)) && Number(form.sortOrder) >= 0 ? Number(form.sortOrder) : 0
});

export default function PagesAdminPage() {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [isFeatured, setIsFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCmsPages, setTotalCmsPages] = useState(0);
  const [form, setForm] = useState<PageForm>(emptyForm);
  const [editForm, setEditForm] = useState<PageForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy: "sortOrder", sortOrder: "asc" });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (isFeatured) params.set("isFeatured", isFeatured);
    return params.toString();
  }, [page, search, status, isFeatured]);

  const loadPages = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<PageListResponse>(`/api/pages?${query}`);
      setPages(response.data?.pages ?? []);
      setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
      setTotalCmsPages(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load pages");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPages();
  }, [query]);

  const updateForm = (field: keyof PageForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "title" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      if (field === "slug" && typeof value === "string") next.slug = slugify(value);
      return next;
    });
  };

  const updateEditForm = (field: keyof PageForm, value: string | boolean) => {
    setEditForm((current) => ({
      ...current,
      [field]: field === "slug" && typeof value === "string" ? slugify(value) : value
    }));
  };

  const createPage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<PageDetailResponse>("/api/pages", {
        method: "POST",
        body: JSON.stringify(payloadFromForm(form))
      });
      setForm(emptyForm);
      setMessage("Page created successfully.");
      await loadPages();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create page");
    } finally {
      setIsCreating(false);
    }
  };

  const beginEdit = (cmsPage: CmsPage) => {
    setEditingId(cmsPage._id);
    setMessage("");
    setError("");
    setEditForm(formFromPage(cmsPage));
  };

  const savePage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<PageDetailResponse>(`/api/pages/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payloadFromForm(editForm))
      });
      setEditingId("");
      setMessage("Page updated successfully.");
      await loadPages();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update page");
    } finally {
      setIsSaving(false);
    }
  };

  const updatePageStatus = async (cmsPage: CmsPage, nextStatus: PageStatus) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<PageDetailResponse>(`/api/pages/${cmsPage._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      setMessage(`Page marked ${nextStatus}.`);
      await loadPages();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update page status");
    }
  };

  const deletePage = async (cmsPage: CmsPage) => {
    if (!(await ask({ title: `Delete the page "${cmsPage.title}"?`, text: "It is gone from your store, and you cannot undo this. Links to it stop working.", yes: "Delete", danger: true }))) return;

    setDeletingId(cmsPage._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/pages/${cmsPage._id}`, { method: "DELETE" });
      setMessage("Page deleted successfully.");
      if (pages.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadPages();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete page");
    } finally {
      setDeletingId("");
    }
  };

  const publishedOnPage = pages.filter((item) => item.status === "published").length;
  const draftOnPage = pages.filter((item) => item.status === "draft").length;
  const featuredOnPage = pages.filter((item) => item.isFeatured).length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">CMS · Pages</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Page Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create client-facing content pages, legal pages, landing pages, and SEO metadata.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900/80 px-4 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto">
              Back to dashboard
            </Link>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total pages" value={String(totalCmsPages)} />
            <SummaryCard label="Published on page" value={String(publishedOnPage)} />
            <SummaryCard label="Draft on page" value={String(draftOnPage)} />
            <SummaryCard label="Featured on page" value={String(featuredOnPage)} />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Create page</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">Add reusable CMS content for storefront and client handoff pages.</p>
            </div>
            <form className="mt-5 space-y-4" onSubmit={createPage}>
              <PageFields form={form} onChange={updateForm} />
              <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                <Checkbox label="Featured" checked={form.isFeatured} onChange={(value) => updateForm("isFeatured", value)} />
                <button type="submit" disabled={isCreating} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                  {isCreating ? "Creating..." : "Create page"}
                </button>
              </div>
            </form>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="grid gap-3 border-b border-zinc-800 bg-zinc-900/70 p-4 md:grid-cols-[1fr_170px_170px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search title, slug, excerpt, content"
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500"
              />
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none focus:border-emerald-500"
              >
                <option value="">All status</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <select
                value={isFeatured}
                onChange={(event) => {
                  setIsFeatured(event.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="">All featured</option>
                <option value="true">Featured</option>
                <option value="false">Not featured</option>
              </select>
            </div>

            <div className="hidden overflow-x-auto xl:block">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Page</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">SEO</th>
                    <th className="px-4 py-3 font-semibold">Published</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-zinc-500" colSpan={5}>
                        Loading pages...
                      </td>
                    </tr>
                  ) : pages.length ? (
                    pages.map((cmsPage) => (
                      <tr key={cmsPage._id} className="align-top hover:bg-zinc-900/60">
                        {editingId === cmsPage._id ? (
                          <td className="px-4 py-4" colSpan={5}>
                            <form className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4" onSubmit={savePage}>
                              <PageFields form={editForm} onChange={updateEditForm} />
                              <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                                <Checkbox label="Featured" checked={editForm.isFeatured} onChange={(value) => updateEditForm("isFeatured", value)} />
                                <button type="submit" disabled={isSaving} className="h-10 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                                  {isSaving ? "Saving..." : "Save page"}
                                </button>
                                <button type="button" onClick={() => setEditingId("")} className="h-10 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                                  Cancel
                                </button>
                              </div>
                            </form>
                          </td>
                        ) : (
                          <>
                            <td className="min-w-[380px] px-4 py-4">
                              <div className="flex items-start gap-4">
                                <PageImage page={cmsPage} />
                                <div>
                                  <p className="font-semibold text-white">{cmsPage.title}</p>
                                  <p className="mt-1 text-zinc-500">/{cmsPage.slug}</p>
                                  <p className="mt-2 max-w-md leading-5 text-zinc-500">{cmsPage.excerpt || cmsPage.content.slice(0, 160)}</p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {cmsPage.isFeatured ? <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-xs font-bold text-sky-300">Featured</span> : null}
                                    <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-semibold text-zinc-400">Sort {cmsPage.sortOrder}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyles[cmsPage.status]}`}>
                                {cmsPage.status}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <p className="font-medium text-zinc-300">{cmsPage.metaTitle || "No meta title"}</p>
                              <p className="mt-1 max-w-xs text-zinc-500">{cmsPage.metaDescription || "No meta description"}</p>
                            </td>
                            <td className="px-4 py-4 text-zinc-500">{formatDate(cmsPage.publishedAt)}</td>
                            <td className="px-4 py-4">
                              <div className="flex w-44 flex-col gap-2">
                                <select
                                  value={cmsPage.status}
                                  onChange={(event) => void updatePageStatus(cmsPage, event.target.value as PageStatus)}
                                  className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold capitalize text-zinc-300 outline-none focus:border-emerald-500"
                                >
                                  {statusOptions.map((option) => (
                                    <option key={option} value={option}>
                                      {option}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex gap-2">
                                  <button type="button" onClick={() => beginEdit(cmsPage)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingId === cmsPage._id}
                                    onClick={() => void deletePage(cmsPage)}
                                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {deletingId === cmsPage._id ? "Deleting..." : "Delete"}
                                  </button>
                                </div>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-zinc-500" colSpan={5}>
                        No pages found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-zinc-800 xl:hidden">
              {isLoading ? (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">Loading pages...</div>
              ) : pages.length ? (
                pages.map((cmsPage) => (
                  <article key={cmsPage._id} className="p-4 sm:p-5">
                    {editingId === cmsPage._id ? (
                      <form className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4" onSubmit={savePage}>
                        <PageFields form={editForm} onChange={updateEditForm} />
                        <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                          <Checkbox label="Featured" checked={editForm.isFeatured} onChange={(value) => updateEditForm("isFeatured", value)} />
                          <button type="submit" disabled={isSaving} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                            {isSaving ? "Saving..." : "Save page"}
                          </button>
                          <button type="button" onClick={() => setEditingId("")} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-start gap-4">
                          <PageImage page={cmsPage} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyles[cmsPage.status]}`}>{cmsPage.status}</span>
                              {cmsPage.isFeatured ? <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-300">Featured</span> : null}
                            </div>
                            <h3 className="mt-2 break-words font-admin-heading text-base font-semibold leading-6 text-white">{cmsPage.title}</h3>
                            <p className="mt-1 break-all font-admin-mono text-xs text-zinc-500">/{cmsPage.slug}</p>
                          </div>
                        </div>

                        <p className="mt-4 text-sm leading-6 text-zinc-500">{cmsPage.excerpt || cmsPage.content.slice(0, 180) || "No excerpt yet."}</p>

                        <dl className="mt-4 grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">SEO title</dt>
                            <dd className="mt-1 text-zinc-300">{cmsPage.metaTitle || "No meta title"}</dd>
                          </div>
                          <div>
                            <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Published</dt>
                            <dd className="mt-1 text-zinc-300">{formatDate(cmsPage.publishedAt)}</dd>
                          </div>
                        </dl>

                        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                          <select
                            value={cmsPage.status}
                            onChange={(event) => void updatePageStatus(cmsPage, event.target.value as PageStatus)}
                            className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold capitalize text-zinc-300 outline-none focus:border-emerald-500"
                          >
                            {statusOptions.map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => beginEdit(cmsPage)} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                            Edit
                          </button>
                          <button type="button" disabled={deletingId === cmsPage._id} onClick={() => void deletePage(cmsPage)} className="h-10 rounded-xl border border-red-500/30 bg-red-500/10 px-3 text-sm font-semibold text-red-300 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50">
                            {deletingId === cmsPage._id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                ))
              ) : (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">No pages found.</div>
              )}
            </div>

            <div className="grid gap-3 border-t border-zinc-800 px-4 py-3 sm:flex sm:items-center sm:justify-between">
              <p className="text-sm text-zinc-500">
                Page {page} of {totalPages}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50">
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50">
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

function PageFields({ form, onChange }: { form: PageForm; onChange: (field: keyof PageForm, value: string | boolean) => void }) {
  return (
    <div className="space-y-4">
      <FieldGroup eyebrow="Content" title="Page identity and body">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Input label="Title" value={form.title} onChange={(value) => onChange("title", value)} />
          <Input label="Slug" value={form.slug} onChange={(value) => onChange("slug", value)} />
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-zinc-300">Status</span>
            <select
              value={form.status}
              onChange={(event) => onChange("status", event.target.value as PageStatus)}
              className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none focus:border-emerald-500"
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <Input label="Sort order" value={form.sortOrder} onChange={(value) => onChange("sortOrder", value)} type="number" />
        </div>
        <Textarea label="Excerpt" value={form.excerpt} onChange={(value) => onChange("excerpt", value)} rows={3} />
        <Textarea label="Content" value={form.content} onChange={(value) => onChange("content", value)} rows={8} />
      </FieldGroup>

      <FieldGroup eyebrow="Media" title="Page and share images">
        <div className="grid gap-4 lg:grid-cols-2">
          <PhotosField single label="Page photo" value={form.featuredImage ? [form.featuredImage] : []} onChange={([url = ""]) => onChange("featuredImage", url)} />
          <PhotosField single label="Photo for shared links" hint="Shown when somebody shares a link to this page on WhatsApp or Facebook. A wide photo works best." value={form.ogImage ? [form.ogImage] : []} onChange={([url = ""]) => onChange("ogImage", url)} />
        </div>
      </FieldGroup>

      <FieldGroup eyebrow="SEO" title="Search metadata">
        <div className="grid gap-4 lg:grid-cols-2">
          <Input label="Meta title" value={form.metaTitle} onChange={(value) => onChange("metaTitle", value)} />
          <Input label="Meta keywords, comma separated" value={form.metaKeywords} onChange={(value) => onChange("metaKeywords", value)} />
        </div>
        <Textarea label="Meta description" value={form.metaDescription} onChange={(value) => onChange("metaDescription", value)} rows={3} />
      </FieldGroup>
    </div>
  );
}

function FieldGroup({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-900/35 p-4">
      <div className="mb-4">
        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">{eyebrow}</p>
        <h3 className="font-admin-heading mt-1 text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function PageImage({ page }: { page: CmsPage }) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-500">
      {page.featuredImage && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={page.featuredImage} alt={page.title} onError={() => setHasError(true)} className="h-full w-full object-cover" />
      ) : (
        page.title.slice(0, 2).toUpperCase()
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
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
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
      />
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
