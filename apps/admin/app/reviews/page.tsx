"use client";

import { Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch } from "../lib/api";
import type { Review, ReviewDetailResponse, ReviewListResponse, ReviewStatus } from "./types";

const statusWords: Record<ReviewStatus, { text: string; color: string }> = {
  pending: { text: "Waiting for you", color: "text-amber-300" },
  approved: { text: "In your store", color: "text-emerald-400" },
  rejected: { text: "Hidden", color: "text-zinc-400" }
};

const emptyForm = { product: "", customerName: "", customerEmail: "", rating: 5, title: "", comment: "", images: [] as string[], isFeatured: false };

type ReviewForm = typeof emptyForm;
type ProductOption = { _id: string; name: string };
type Tab = ReviewStatus | "";

const pageSize = 20;

const customerOf = (review: Review) => review.customerName?.trim() || "A customer";
const productOf = (review: Review) => (review.product && typeof review.product === "object" ? review.product : null);
const day = (value?: string | null) => (value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value)) : "");

const formFromReview = (review: Review): ReviewForm => ({
  product: productOf(review)?._id ?? "",
  customerName: review.customerName ?? "",
  customerEmail: review.customerEmail ?? "",
  rating: Math.min(5, Math.max(1, Math.round(review.rating) || 5)),
  title: review.title ?? "",
  comment: review.comment ?? "",
  images: review.images?.filter(Boolean) ?? [],
  isFeatured: Boolean(review.isFeatured)
});

const formProblem = (form: ReviewForm, isNew: boolean) => {
  if (isNew && !form.product) return "Choose the product this review is about.";
  if (!form.customerName.trim()) return "Write the customer's name.";
  if (!/^\S+@\S+\.\S+$/.test(form.customerEmail.trim())) return "Write the customer's email, for example name@example.com.";
  if (!form.comment.trim()) return "Write what the customer said.";
  return "";
};

export default function ReviewsPage() {
  const toast = useAdminToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [summary, setSummary] = useState<ReviewListResponse["summary"] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  // Null until the address is read: a notification opens this page on the waiting reviews.
  const [tab, setTab] = useState<Tab | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    if (tab === null) return "";
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (search.trim()) params.set("search", search.trim());
    if (tab) params.set("status", tab);
    return params.toString();
  }, [page, search, tab]);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("status") ?? "";
    setTab(asked in statusWords ? (asked as Tab) : "");
    if (window.location.hash === "#create-review") setIsAdding(true);
    apiFetch<{ items: ProductOption[] }>("/api/products?page=1&limit=100&isActive=true")
      .then((response) => setProducts(response.data?.items ?? []))
      .catch(() => setProducts([]));
  }, []);

  const loadReviews = async (isCurrent = () => true) => {
    try {
      const { data } = await apiFetch<ReviewListResponse>(`/api/reviews?${query}`);
      if (!isCurrent()) return;
      setReviews(data?.reviews ?? []);
      setTotal(data?.pagination.total ?? 0);
      setTotalPages(Math.max(1, data?.pagination.totalPages ?? 1));
      setSummary(data?.summary ?? null);
      setError("");
      // The last review of the last page is gone: go to the page before it.
      if (!data?.reviews.length && page > 1) setPage(page - 1);
    } catch (loadError) {
      if (isCurrent()) setError(loadError instanceof Error ? loadError.message : "Unable to load the reviews");
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!query) return;
    let isLatest = true;
    const timer = window.setTimeout(() => void loadReviews(() => isLatest), search ? 250 : 0);
    return () => {
      isLatest = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const showTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    setEditingId("");
  };

  const change = async (review: Review, request: () => Promise<unknown>, done: string) => {
    setBusyId(review._id);
    try {
      await request();
      toast.success(done);
      await loadReviews();
    } catch (changeError) {
      toast.error(changeError instanceof Error ? changeError.message : "Unable to change this review");
    } finally {
      setBusyId("");
    }
  };

  const setStatus = (review: Review, status: ReviewStatus) =>
    change(
      review,
      () => apiFetch<ReviewDetailResponse>(`/api/reviews/${review._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
      status === "approved" ? "Shoppers can read this review now." : "Hidden. Shoppers do not see this review."
    );

  const setFeatured = (review: Review, isFeatured: boolean) =>
    change(
      review,
      () => apiFetch<ReviewDetailResponse>(`/api/reviews/${review._id}`, { method: "PATCH", body: JSON.stringify({ isFeatured }) }),
      isFeatured ? "Added to your home page." : "Taken off your home page."
    );

  const deleteReview = async (review: Review) => {
    if (!(await ask({ title: `Delete the review of ${customerOf(review)}?`, text: "It is gone from your store, and you cannot undo this. You can also hide it instead.", yes: "Delete", danger: true }))) return;
    void change(review, () => apiFetch(`/api/reviews/${review._id}`, { method: "DELETE" }), "Review deleted.");
  };

  const save = async (form: ReviewForm, review?: Review) => {
    const { product, ...words } = form;
    const body = { ...words, customerName: form.customerName.trim(), customerEmail: form.customerEmail.trim(), title: form.title.trim(), comment: form.comment.trim() };
    await apiFetch<ReviewDetailResponse>(review ? `/api/reviews/${review._id}` : "/api/reviews/staff", { method: review ? "PATCH" : "POST", body: JSON.stringify(review ? body : { ...body, product }) });
    toast.success(review ? "Review saved." : "Review added. Press “Show in store” when it is ready.");
    setEditingId("");
    setIsAdding(false);
    if (!review && tab && tab !== "pending") showTab("pending");
    else await loadReviews();
  };

  const tabs: Array<[Tab, string, number | undefined]> = [
    ["", "All", summary?.total],
    ["pending", "Waiting", summary?.pending],
    ["approved", "In store", summary?.approved],
    ["rejected", "Hidden", summary?.rejected]
  ];
  const nothing = search.trim()
    ? "No review fits this search."
    : { "": "No reviews yet. They come in from your product pages.", pending: "Nothing is waiting for you.", approved: "No review is in your store yet.", rejected: "You have not hidden any review." }[tab ?? ""];

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1000px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Reviews</h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-400">
                What customers say about your products. You choose which ones shoppers see.
                {summary?.total ? ` ${summary.averageRating} out of 5 stars so far.` : ""}
              </p>
            </div>
            <button type="button" aria-expanded={isAdding} onClick={() => setIsAdding(!isAdding)} className="min-h-12 w-full rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-white transition hover:border-white sm:w-auto">{isAdding ? "Close" : "Add a review"}</button>
          </header>

          {isAdding ? (
            <section aria-label="Add a review" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-xl font-semibold text-white">Add a review</h2>
              <p className="mt-2 text-base leading-7 text-zinc-400">For something a real customer told you, for example on WhatsApp. Ask them first if you may show it.</p>
              <ReviewFields products={products} onSave={(form) => save(form)} onCancel={() => setIsAdding(false)} />
            </section>
          ) : null}

          {error ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}

          <section aria-label="Reviews" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
            <div className="space-y-4 border-b border-zinc-800 p-4">
              <div role="group" aria-label="Which reviews" className="grid grid-cols-2 gap-2 sm:flex">
                {tabs.map(([value, label, count]) => (
                  <button key={value} type="button" aria-pressed={tab === value} onClick={() => showTab(value)} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition ${tab === value ? "border-emerald-500 bg-emerald-500/10 text-white" : "border-zinc-700 text-zinc-300 hover:border-zinc-500"}`}>
                    {label}{count ? <span className={`ml-2 ${value === "pending" ? "text-amber-300" : "text-zinc-400"}`}>{count}</span> : null}
                  </button>
                ))}
              </div>
              {search || (summary?.total ?? 0) > 5 ? <Input label="Search" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Customer, product or words" /> : null}
            </div>

            {isLoading ? <p className="px-5 py-14 text-center text-sm text-zinc-400">Loading the reviews...</p> : null}
            {!isLoading && !reviews.length && !error ? <p className="px-5 py-14 text-center text-sm leading-6 text-zinc-400">{nothing}</p> : null}

            <ul className="divide-y divide-zinc-800">
              {reviews.map((review) => {
                const product = productOf(review);
                const status = statusWords[review.status];
                const isBusy = busyId === review._id;
                if (editingId === review._id) {
                  return (
                    <li key={review._id} className="p-5">
                      <h2 className="text-lg font-semibold text-white">Edit the review of {customerOf(review)}</h2>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">Fix typing mistakes or take out private details, but keep what the customer meant.</p>
                      <ReviewFields review={review} onSave={(form) => save(form, review)} onCancel={() => setEditingId("")} />
                    </li>
                  );
                }
                return (
                  <li key={review._id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <Stars rating={review.rating} />
                      <p className={`text-sm font-semibold ${status.color}`}>{status.text}{review.isFeatured && review.status === "approved" ? " and on your home page" : ""}</p>
                    </div>
                    {review.title ? <h2 className="mt-3 break-words text-base font-semibold text-white">{review.title}</h2> : null}
                    {review.comment ? <p className="mt-2 whitespace-pre-line break-words text-base leading-7 text-zinc-300">{review.comment}</p> : null}
                    {review.images?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {review.images.filter(Boolean).map((image) => (
                          <a key={image} href={image} target="_blank" rel="noreferrer" className="block h-20 w-16 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={image} alt={`Photo from ${customerOf(review)}`} loading="lazy" className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                    <p className="mt-3 break-words text-sm leading-6 text-zinc-400">
                      {[customerOf(review), product?.name ?? "This product was deleted", day(review.createdAt)].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {review.status !== "approved" ? <button type="button" disabled={isBusy} onClick={() => void setStatus(review, "approved")} className="min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50">Show in store</button> : null}
                      {review.status === "approved" ? <RowButton disabled={isBusy} onClick={() => void setFeatured(review, !review.isFeatured)}>{review.isFeatured ? "Take off home page" : "Show on home page"}</RowButton> : null}
                      {review.status !== "rejected" ? <RowButton disabled={isBusy} onClick={() => void setStatus(review, "rejected")}>Hide</RowButton> : null}
                      <RowButton onClick={() => setEditingId(review._id)}>Edit</RowButton>
                      <RowButton danger disabled={isBusy} onClick={() => void deleteReview(review)}>Delete</RowButton>
                    </div>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 px-5 py-4 text-sm text-zinc-400">
                <span>Page {page} of {totalPages}, {total} reviews</span>
                <div className="flex gap-2">
                  <RowButton disabled={page <= 1} onClick={() => setPage(page - 1)}>Back</RowButton>
                  <RowButton disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</RowButton>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <p role="img" aria-label={`${rating} out of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => <Star key={star} aria-hidden className={`h-5 w-5 ${star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-zinc-600"}`} />)}
    </p>
  );
}

function ReviewFields({ review, products, onSave, onCancel }: { review?: Review; products?: ProductOption[]; onSave: (form: ReviewForm) => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState<ReviewForm>(() => (review ? formFromReview(review) : emptyForm));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const update = <Field extends keyof ReviewForm>(field: Field, value: ReviewForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = formProblem(form, !review);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save this review");
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-5">
      {products ? <Select label="Product" value={form.product} onChange={(value) => update("product", value)} options={[["", "Choose a product"], ...products.map((product): [string, string] => [product._id, product.name])]} /> : null}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-zinc-300">Stars</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} type="button" aria-label={`${star} ${star === 1 ? "star" : "stars"}`} aria-pressed={form.rating === star} onClick={() => update("rating", star)} className="grid h-12 w-12 place-items-center rounded-xl transition hover:bg-zinc-900">
              <Star aria-hidden className={`h-7 w-7 ${star <= form.rating ? "fill-amber-400 text-amber-400" : "text-zinc-600"}`} />
            </button>
          ))}
        </div>
      </fieldset>
      <Area label="What the customer said" value={form.comment} onChange={(value) => update("comment", value)} />
      <Input label="Short title (optional)" value={form.title} onChange={(value) => update("title", value)} placeholder="Just as in the photo" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Customer's name" value={form.customerName} onChange={(value) => update("customerName", value)} />
        <Input label="Customer's email" hint="Only you see it." value={form.customerEmail} onChange={(value) => update("customerEmail", value)} />
      </div>
      <PhotosField label="Photos from the customer (optional)" value={form.images} onChange={(images) => update("images", images)} />
      <Toggle label="Also show it on the home page" checked={form.isFeatured} onChange={(value) => update("isFeatured", value)} />
      {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{error}</p> : null}
      <div className="flex gap-3">
        <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none">{isSaving ? "Saving..." : review ? "Save changes" : "Add review"}</button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button>
      </div>
    </form>
  );
}
