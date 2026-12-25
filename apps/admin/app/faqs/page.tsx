"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { FAQ, FAQCategory, FAQDetailResponse, FAQListResponse } from "./types";
import { ask } from "../components/AskWindow";

const faqCategories: FAQCategory[] = ["general", "orders", "shipping", "returns", "payments", "products", "account", "technical", "other"];
const sortOptions = ["sortOrder", "createdAt", "updatedAt", "question"] as const;
const sortDirections = ["asc", "desc"] as const;

const emptyForm = {
  question: "",
  answer: "",
  slug: "",
  category: "general" as FAQCategory,
  tags: "",
  isActive: true,
  isFeatured: false,
  sortOrder: "0"
};

type FAQForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const splitTags = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(value));
const formFromFAQ = (faq: FAQ): FAQForm => ({
  question: faq.question,
  answer: faq.answer,
  slug: faq.slug,
  category: faq.category,
  tags: faq.tags.join(", "),
  isActive: faq.isActive,
  isFeatured: faq.isFeatured,
  sortOrder: String(faq.sortOrder)
});
const payloadFromForm = (form: FAQForm) => ({
  question: form.question,
  answer: form.answer,
  slug: form.slug || slugify(form.question),
  category: form.category,
  tags: splitTags(form.tags),
  isActive: form.isActive,
  isFeatured: form.isFeatured,
  sortOrder: Number(form.sortOrder)
});

export default function FAQsPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState("");
  const [isFeatured, setIsFeatured] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("sortOrder");
  const [sortOrder, setSortOrder] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFAQs, setTotalFAQs] = useState(0);
  const [form, setForm] = useState<FAQForm>(emptyForm);
  const [selectedFAQ, setSelectedFAQ] = useState<FAQ | null>(null);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sortBy,
      sortOrder
    });
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (isActive) params.set("isActive", isActive);
    if (isFeatured) params.set("isFeatured", isFeatured);
    return params.toString();
  }, [page, search, category, isActive, isFeatured, sortBy, sortOrder]);

  const loadFAQs = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<FAQListResponse>(`/api/faqs?${query}`);
      const loadedFAQs = response.data?.faqs ?? [];
      setFaqs(loadedFAQs);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalFAQs(response.data?.pagination.total ?? 0);
      if (selectedFAQ) {
        const refreshedFAQ = loadedFAQs.find((faq) => faq._id === selectedFAQ._id) ?? null;
        setSelectedFAQ(refreshedFAQ);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load FAQs");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadFAQs();
  }, [query]);

  const updateForm = (field: keyof FAQForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "question" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      if (field === "slug" && typeof value === "string") next.slug = slugify(value);
      return next;
    });
  };

  const startCreate = () => {
    setMode("create");
    setSelectedFAQ(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const startEdit = (faq: FAQ) => {
    setMode("edit");
    setSelectedFAQ(faq);
    setForm(formFromFAQ(faq));
    setMessage("");
    setError("");
  };

  const saveFAQ = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      if (mode === "edit" && selectedFAQ) {
        const response = await apiFetch<FAQDetailResponse>(`/api/faqs/${selectedFAQ._id}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form))
        });
        setSelectedFAQ(response.data?.faq ?? null);
        setMessage("FAQ updated successfully.");
      } else {
        await apiFetch<FAQDetailResponse>("/api/faqs", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form))
        });
        setForm(emptyForm);
        setMode("create");
        setMessage("FAQ created successfully.");
      }
      await loadFAQs();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save FAQ");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (faq: FAQ) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<FAQDetailResponse>(`/api/faqs/${faq._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !faq.isActive })
      });
      setMessage(`FAQ ${faq.isActive ? "deactivated" : "activated"}.`);
      await loadFAQs();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update FAQ status");
    }
  };

  const deleteFAQ = async (faq: FAQ) => {
    if (!(await ask({ title: "Delete this question?", text: `"${faq.question}" is gone from your store, and you cannot undo this.`, yes: "Delete", danger: true }))) return;

    setDeletingId(faq._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/faqs/${faq._id}`, { method: "DELETE" });
      if (selectedFAQ?._id === faq._id) startCreate();
      setMessage("FAQ deleted successfully.");
      if (faqs.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadFAQs();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete FAQ");
    } finally {
      setDeletingId("");
    }
  };

  const activeOnPage = faqs.filter((faq) => faq.isActive).length;
  const featuredOnPage = faqs.filter((faq) => faq.isFeatured).length;
  const categoryCountOnPage = new Set(faqs.map((faq) => faq.category)).size;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">CMS - FAQs</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">FAQ Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Maintain storefront support content with categories, featured entries, tags, and ordering.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total FAQs" value={String(totalFAQs)} />
            <SummaryCard label="Active on page" value={String(activeOnPage)} />
            <SummaryCard label="Featured on page" value={String(featuredOnPage)} />
            <SummaryCard label="Categories on page" value={String(categoryCountOnPage)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 p-4 text-sm font-medium text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
            <div className="space-y-4">
              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 2xl:grid-cols-[minmax(260px,1fr)_150px_130px_140px_150px_120px]">
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search question, answer, category, tags"
                    className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <Select value={category} onChange={setCategory} options={faqCategories} label="All categories" />
                  <select
                    value={isActive}
                    onChange={(event) => {
                      setIsActive(event.target.value);
                      setPage(1);
                    }}
                    className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
                    className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="">All featured</option>
                    <option value="true">Featured</option>
                    <option value="false">Not featured</option>
                  </select>
                  <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                  <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                      <tr>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">FAQ</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Category</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Tags</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Sort</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {isLoading ? (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                            Loading FAQs...
                          </td>
                        </tr>
                      ) : faqs.length ? (
                        faqs.map((faq) => (
                          <tr key={faq._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedFAQ?._id === faq._id ? "bg-zinc-900/70" : ""}`}>
                            <td className="min-w-[360px] border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{faq.question}</p>
                              <p className="mt-1 text-zinc-500">/{faq.slug}</p>
                              <p className="mt-2 max-w-lg leading-5 text-zinc-400">{faq.answer}</p>
                              <p className="mt-2 text-xs text-zinc-500">Updated {formatDate(faq.updatedAt)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-bold capitalize text-zinc-300">{formatLabel(faq.category)}</span>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex max-w-xs flex-wrap gap-1.5">
                                {faq.tags.length ? (
                                  faq.tags.map((tag) => (
                                    <span key={tag} className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-xs font-semibold text-sky-300">
                                      {tag}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-zinc-500">No tags</span>
                                )}
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex flex-col gap-2">
                                <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold ${faq.isActive ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>
                                  {faq.isActive ? "Active" : "Inactive"}
                                </span>
                                {faq.isFeatured ? <span className="w-fit rounded-full border border-violet-500/50 bg-violet-500/10 px-2.5 py-1 text-xs font-bold text-violet-400">Featured</span> : null}
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4 font-semibold text-zinc-300">{faq.sortOrder}</td>
                            <td className="px-4 py-4">
                              <div className="flex w-40 flex-col gap-2">
                                <button type="button" onClick={() => startEdit(faq)} className="rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">
                                  Edit
                                </button>
                                <button type="button" onClick={() => void toggleStatus(faq)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900">
                                  {faq.isActive ? "Deactivate" : "Activate"}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === faq._id}
                                  onClick={() => void deleteFAQ(faq)}
                                  className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {deletingId === faq._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                            No FAQs found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-400">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                      Previous
                    </button>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{mode === "edit" ? "Edit FAQ" : "Create FAQ"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{mode === "edit" ? selectedFAQ?.question ?? "Selected FAQ" : "New FAQ"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">
                  New
                </button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveFAQ}>
                <Input label="Question" value={form.question} onChange={(value) => updateForm("question", value)} />
                <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", value)} />
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-zinc-300">Category</span>
                  <Select value={form.category} onChange={(value) => updateForm("category", value as FAQCategory)} options={faqCategories} label="Select category" />
                </label>
                <Textarea label="Answer" value={form.answer} onChange={(value) => updateForm("answer", value)} rows={7} />
                <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                <Input label="Sort order" value={form.sortOrder} onChange={(value) => updateForm("sortOrder", value)} type="number" />
                <div className="flex flex-wrap gap-3">
                  <Checkbox label="Active" checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
                  <Checkbox label="Featured" checked={form.isFeatured} onChange={(value) => updateForm("isFeatured", value)} />
                </div>
                <button type="submit" disabled={isSaving || !form.question.trim() || !form.answer.trim()} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">
                  {isSaving ? "Saving..." : mode === "edit" ? "Save FAQ" : "Create FAQ"}
                </button>
              </form>
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {formatLabel(option)}
        </option>
      ))}
    </select>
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
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200">
      <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      <span>{label}</span>
    </label>
  );
}
