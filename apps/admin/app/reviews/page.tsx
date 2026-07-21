"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Review, ReviewDetailResponse, ReviewListResponse, ReviewStatus } from "./types";

const statusOptions: ReviewStatus[] = ["pending", "approved", "rejected"];

const statusStyles: Record<ReviewStatus, string> = {
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  approved: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  rejected: "border-red-500/50 bg-red-500/10 text-red-400",
};

const emptyForm = {
  product: "",
  customerName: "",
  customerEmail: "",
  rating: "5",
  title: "",
  comment: "",
  images: "",
  isFeatured: false,
};

type ReviewForm = typeof emptyForm;

type ProductOption = {
  _id: string;
  name: string;
  slug?: string;
  images?: string[];
};

const safeText = (value: string | null | undefined, fallback: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
};

const safeImages = (review: Review) =>
  Array.isArray(review.images) ? review.images.filter(Boolean) : [];

const safeRating = (value: number) => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(5, Math.max(0, value));
};

const formatDate = (value?: string | null) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const productName = (product: Review["product"]) => {
  if (!product) return "Product unavailable";
  if (typeof product === "string") return product || "Product unavailable";
  return product.name || product.slug || product._id || "Product unavailable";
};

const productImage = (product: Review["product"]) => {
  if (!product || typeof product === "string") return "";
  return product.images?.[0] ?? "";
};

const reviewInitials = (review: Review) =>
  safeText(review.customerName || review.title, "RV")
    .slice(0, 2)
    .toUpperCase();
const productInitials = (product: Review["product"]) =>
  productName(product).slice(0, 2).toUpperCase();

const splitImages = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const readRating = (value: string) => {
  const rating = Number(value);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error("Rating must be between 1 and 5.");
  }
  return rating;
};

const validateImageUrls = (value: string) => {
  const images = splitImages(value);
  for (const image of images) {
    try {
      const url = new URL(image);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid protocol");
    } catch {
      throw new Error("Image URLs must be valid http or https links.");
    }
  }
  return images;
};

const payloadFromForm = (form: ReviewForm, { requireProduct }: { requireProduct: boolean }) => {
  const product = form.product.trim();
  const customerName = form.customerName.trim();
  const customerEmail = form.customerEmail.trim().toLowerCase();
  const title = form.title.trim();
  const comment = form.comment.trim();

  if (requireProduct && !product) throw new Error("Choose the reviewed product.");
  if (!customerName) throw new Error("Customer name is required.");
  if (!customerEmail) throw new Error("Customer email is required.");
  if (!comment) throw new Error("Customer feedback is required.");

  return {
    ...(requireProduct ? { product } : {}),
    customerName,
    customerEmail,
    rating: readRating(form.rating),
    title,
    comment,
    images: validateImageUrls(form.images),
    isFeatured: form.isFeatured,
  };
};

const formFromReview = (review: Review): ReviewForm => ({
  product: typeof review.product === "string" ? review.product : (review.product?._id ?? ""),
  customerName: safeText(review.customerName, ""),
  customerEmail: safeText(review.customerEmail, ""),
  rating: String(safeRating(review.rating) || 5),
  title: safeText(review.title, ""),
  comment: safeText(review.comment, ""),
  images: safeImages(review).join(", "),
  isFeatured: Boolean(review.isFeatured),
});

export default function ReviewsPage() {
  const toast = useAdminToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [statusUpdatingId, setStatusUpdatingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editForm, setEditForm] = useState<ReviewForm>(emptyForm);
  const [createForm, setCreateForm] = useState<ReviewForm>(emptyForm);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
    if (status) params.set("status", status);
    return params.toString();
  }, [page, pageSize, appliedSearch, status]);

  const loadReviews = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ReviewListResponse>(`/api/reviews?${query}`);
      setReviews(response.data?.reviews ?? []);
      setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
      setTotalReviews(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load reviews";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await apiFetch<{ items: ProductOption[] }>(
        "/api/products?page=1&limit=100&isActive=true",
      );
      setProducts(response.data?.items ?? []);
    } catch {
      setProducts([]);
    }
  };

  useEffect(() => {
    void loadReviews();
  }, [query]);

  useEffect(() => {
    void loadProducts();
    if (window.location.hash === "#create-review") setShowCreate(true);
  }, []);

  const updateEditForm = (field: keyof ReviewForm, value: string | boolean) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const updateCreateForm = (field: keyof ReviewForm, value: string | boolean) => {
    setCreateForm((current) => ({ ...current, [field]: value }));
  };

  const createReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<ReviewDetailResponse>("/api/reviews", {
        method: "POST",
        body: JSON.stringify(payloadFromForm(createForm, { requireProduct: true })),
      });
      setCreateForm(emptyForm);
      setShowCreate(false);
      setMessage("Review created successfully. Approve it to make it visible.");
      toast.success("Review created successfully.");
      await loadReviews();
    } catch (createError) {
      const message =
        createError instanceof Error ? createError.message : "Unable to create review";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const beginEdit = (review: Review) => {
    setEditingId(review._id);
    setMessage("");
    setError("");
    setEditForm(formFromReview(review));
  };

  const saveReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<ReviewDetailResponse>(`/api/reviews/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payloadFromForm(editForm, { requireProduct: false })),
      });
      setEditingId("");
      setMessage("Review updated successfully.");
      toast.success("Review updated successfully.");
      await loadReviews();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Unable to update review";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (review: Review, nextStatus: ReviewStatus) => {
    if (review.status === nextStatus || statusUpdatingId) return;
    setMessage("");
    setError("");
    setStatusUpdatingId(review._id);
    try {
      await apiFetch<ReviewDetailResponse>(`/api/reviews/${review._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setMessage(`Review marked as ${nextStatus}.`);
      toast.success(`Review marked as ${nextStatus}.`);
      await loadReviews();
    } catch (statusError) {
      const message =
        statusError instanceof Error ? statusError.message : "Unable to update review status";
      setError(message);
      toast.error(message);
    } finally {
      setStatusUpdatingId("");
    }
  };

  const deleteReview = async (review: Review) => {
    const confirmed = window.confirm(
      `Delete review from ${safeText(review.customerName, "this customer")}?`,
    );
    if (!confirmed) return;

    setDeletingId(review._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/reviews/${review._id}`, { method: "DELETE" });
      setMessage("Review deleted successfully.");
      toast.success("Review deleted successfully.");
      if (reviews.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadReviews();
      }
    } catch (deleteError) {
      const message =
        deleteError instanceof Error ? deleteError.message : "Unable to delete review";
      setError(message);
      toast.error(message);
    } finally {
      setDeletingId("");
    }
  };

  const pendingOnPage = reviews.filter((review) => review.status === "pending").length;
  const approvedOnPage = reviews.filter((review) => review.status === "approved").length;
  const featuredOnPage = reviews.filter((review) => review.isFeatured).length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">
                  Content
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Reviews & Testimonials
                </h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Moderate customer reviews, approve genuine feedback, and feature the best
                  testimonials.
                </p>
              </div>
              <div className="grid gap-3 sm:flex sm:flex-wrap sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreate((v) => !v)}
                  className="h-11 rounded-xl border border-emerald-500 bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  {showCreate ? "Close Form" : "+ Create Review"}
                </button>
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </section>

          {/* Summary Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Reviews" value={String(totalReviews)} />
            <SummaryCard label="Pending Moderation" value={String(pendingOnPage)} />
            <SummaryCard label="Approved" value={String(approvedOnPage)} />
            <SummaryCard label="Featured Testimonials" value={String(featuredOnPage)} />
          </section>

          {message && (
            <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 p-4 text-sm font-medium text-emerald-400">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">
              {error}
            </div>
          )}

          {/* Create Review Form */}
          {showCreate && (
            <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                  Add New Customer Review
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-400 sm:text-base">
                  Create a review that can be approved and featured as a testimonial.
                </p>
              </div>

              <form className="space-y-6 p-5 sm:p-6" onSubmit={createReview}>
                <div className="grid gap-6 lg:grid-cols-4">
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-zinc-300">
                      Reviewed Product
                    </label>
                    <select
                      value={createForm.product}
                      onChange={(e) => updateCreateForm("product", e.target.value)}
                      required
                      className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Select Product</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Customer Name"
                    value={createForm.customerName}
                    onChange={(v) => updateCreateForm("customerName", v)}
                  />
                  <Input
                    label="Customer Email"
                    type="email"
                    value={createForm.customerEmail}
                    onChange={(v) => updateCreateForm("customerEmail", v)}
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-2">
                    <Input
                      label="Rating (1-5)"
                      value={createForm.rating}
                      onChange={(v) => updateCreateForm("rating", v)}
                      type="number"
                      min="1"
                      max="5"
                    />
                  </div>
                  <div className="lg:col-span-10">
                    <Input
                      label="Review Title"
                      value={createForm.title}
                      onChange={(v) => updateCreateForm("title", v)}
                      placeholder="Excellent quality and fast delivery!"
                    />
                  </div>
                </div>

                <Textarea
                  label="Customer Comment"
                  value={createForm.comment}
                  onChange={(v) => updateCreateForm("comment", v)}
                />

                <Input
                  label="Image URLs (comma separated)"
                  value={createForm.images}
                  onChange={(v) => updateCreateForm("images", v)}
                  helper="Optional - Add product or customer photos"
                />

                <div className="flex flex-col justify-between gap-6 border-t border-zinc-800 pt-6 sm:flex-row sm:items-center">
                  <Checkbox
                    label="Feature as testimonial on homepage"
                    checked={createForm.isFeatured}
                    onChange={(v) => updateCreateForm("isFeatured", v)}
                  />
                  <div className="grid gap-3 sm:flex sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-6 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="h-11 rounded-xl border border-emerald-500 bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:border-zinc-700 disabled:bg-zinc-700 disabled:text-zinc-500"
                    >
                      {isSaving ? "Creating..." : "Create Review"}
                    </button>
                  </div>
                </div>
              </form>
            </section>
          )}

          {/* Reviews Table */}
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Filters */}
            <div className="grid gap-4 border-b border-zinc-800 bg-zinc-900 p-5 xl:grid-cols-[auto_minmax(0,1fr)] xl:items-center">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-zinc-400">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-zinc-400">entries</span>
              </div>

              <div className="grid gap-3 lg:grid-cols-[180px_minmax(0,1fr)] xl:justify-end">
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500"
                >
                  <option value="">All Statuses</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setAppliedSearch(search.trim());
                    setPage(1);
                  }}
                  className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search reviews, customer or product..."
                    className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500 lg:w-80"
                  />
                  <button
                    type="submit"
                    className="h-11 rounded-xl border border-emerald-500 bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                  >
                    Search
                  </button>
                </form>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1060px] border-collapse text-sm">
                <thead className="bg-zinc-900">
                  <tr className="border-b border-zinc-700">
                    <th className="w-[35%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Review
                    </th>
                    <th className="w-[22%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Product
                    </th>
                    <th className="w-[9%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Rating
                    </th>
                    <th className="w-[11%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Status
                    </th>
                    <th className="w-[10%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Featured
                    </th>
                    <th className="w-[13%] px-5 py-4 text-right font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        Loading reviews...
                      </td>
                    </tr>
                  ) : reviews.length > 0 ? (
                    reviews.map((review) => (
                      <ReviewRow
                        key={review._id}
                        review={review}
                        editingId={editingId}
                        editForm={editForm}
                        isSaving={isSaving}
                        deletingId={deletingId}
                        statusUpdatingId={statusUpdatingId}
                        onBeginEdit={beginEdit}
                        onCancelEdit={() => setEditingId("")}
                        onDelete={deleteReview}
                        onSave={saveReview}
                        onStatusChange={updateStatus}
                        onEditFormChange={updateEditForm}
                      />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        No reviews found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} / {totalReviews} total reviews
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
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK MODE COMPONENTS ==================== */

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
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
  helper,
  placeholder,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  helper?: string;
  placeholder?: string;
  min?: string;
  max?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      {helper && <p className="mt-1.5 text-xs text-zinc-500">{helper}</p>}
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
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        className="min-h-28 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-white">
      <span
        className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <span
          className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`}
        />
      </span>
      <span className="text-sm font-medium text-zinc-200">{label}</span>
    </label>
  );
}

/* ReviewRow - Dark Mode Updated */
function ReviewRow({
  review,
  editingId,
  editForm,
  isSaving,
  deletingId,
  statusUpdatingId,
  onBeginEdit,
  onCancelEdit,
  onDelete,
  onSave,
  onStatusChange,
  onEditFormChange,
}: {
  review: Review;
  editingId: string;
  editForm: ReviewForm;
  isSaving: boolean;
  deletingId: string;
  statusUpdatingId: string;
  onBeginEdit: (review: Review) => void;
  onCancelEdit: () => void;
  onDelete: (review: Review) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onStatusChange: (review: Review, nextStatus: ReviewStatus) => void;
  onEditFormChange: (field: keyof ReviewForm, value: string | boolean) => void;
}) {
  const images = safeImages(review);
  const rating = safeRating(review.rating);
  const title = safeText(review.title, "Untitled review");
  const customerName = safeText(review.customerName, "Unknown customer");
  const customerEmail = safeText(review.customerEmail, "No email");
  const comment = safeText(review.comment, "No comment provided.");

  if (editingId === review._id) {
    return (
      <tr className="bg-zinc-900/50">
        <td className="border-b border-zinc-700 px-5 py-6" colSpan={6}>
          <form
            className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5"
            onSubmit={onSave}
          >
            <div className="grid gap-4 lg:grid-cols-4">
              <Input
                label="Customer Name"
                value={editForm.customerName}
                onChange={(v: string) => onEditFormChange("customerName", v)}
              />
              <Input
                label="Customer Email"
                value={editForm.customerEmail}
                onChange={(v: string) => onEditFormChange("customerEmail", v)}
              />
              <Input
                label="Rating"
                value={editForm.rating}
                onChange={(v: string) => onEditFormChange("rating", v)}
                type="number"
                min="1"
                max="5"
              />
              <Input
                label="Review Title"
                value={editForm.title}
                onChange={(v: string) => onEditFormChange("title", v)}
              />
            </div>
            <Textarea
              label="Customer Comment"
              value={editForm.comment}
              onChange={(v: string) => onEditFormChange("comment", v)}
            />
            <Input
              label="Image URLs (comma separated)"
              value={editForm.images}
              onChange={(v: string) => onEditFormChange("images", v)}
            />

            <div className="flex flex-wrap gap-4">
              <Checkbox
                label="Feature as testimonial"
                checked={editForm.isFeatured}
                onChange={(v: boolean) => onEditFormChange("isFeatured", v)}
              />
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl border border-emerald-500 bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:border-zinc-700 disabled:bg-zinc-700 disabled:text-zinc-500"
              >
                {isSaving ? "Saving..." : "Save Review"}
              </button>
              <button
                type="button"
                onClick={onCancelEdit}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm text-zinc-300 transition hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-zinc-900/70 transition-all duration-200">
      <td className="border-r border-zinc-800 px-5 py-5 align-top">
        <div className="flex gap-4">
          <ImageThumb
            src={images[0] ?? ""}
            alt={title}
            fallback={reviewInitials(review)}
            size="large"
          />
          <div className="min-w-0">
            <p className="max-w-[300px] truncate font-semibold text-white" title={title}>
              {title}
            </p>
            <p
              className="mt-1 max-w-[300px] truncate text-sm font-medium text-zinc-300"
              title={`${customerName} / ${customerEmail}`}
            >
              {customerName} / {customerEmail}
            </p>
            <p className="mt-2 line-clamp-2 max-w-[340px] text-sm leading-6 text-zinc-400">
              {comment}
            </p>
          </div>
        </div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 align-top">
        <div className="flex items-center gap-3">
          <ImageThumb
            src={productImage(review.product)}
            alt={productName(review.product)}
            fallback={productInitials(review.product)}
            size="small"
          />
          <div className="min-w-0">
            <p
              className="max-w-[190px] truncate font-medium text-white"
              title={productName(review.product)}
            >
              {productName(review.product)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{formatDate(review.createdAt)}</p>
          </div>
        </div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <div className="font-admin-mono font-semibold text-white">{rating}/5</div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <span
          className={`inline-flex rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusStyles[review.status as ReviewStatus]}`}
        >
          {review.status.toUpperCase()}
        </span>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <span
          className={`inline-flex rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${review.isFeatured ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}
        >
          {review.isFeatured ? "FEATURED" : "NO"}
        </span>
      </td>
      <td className="px-5 py-5 text-right align-top">
        <div className="flex flex-col gap-2">
          <select
            value={review.status}
            disabled={statusUpdatingId === review._id}
            onChange={(e) => void onStatusChange(review, e.target.value as ReviewStatus)}
            className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              onClick={() => onBeginEdit(review)}
              className="flex-1 rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
            >
              Edit
            </button>
            <button
              disabled={deletingId === review._id}
              onClick={() => void onDelete(review)}
              className="flex-1 rounded-xl border border-red-900 px-3 py-2.5 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:opacity-50"
            >
              {deletingId === review._id ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}

function ImageThumb({
  src,
  alt,
  fallback,
  size,
}: {
  src: string;
  alt: string;
  fallback: string;
  size: "small" | "large";
}) {
  const [hasError, setHasError] = useState(false);
  const sizeClass = size === "large" ? "h-16 w-16" : "h-12 w-12";

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-sm font-bold text-zinc-500`}
    >
      {src && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        fallback
      )}
    </div>
  );
}
