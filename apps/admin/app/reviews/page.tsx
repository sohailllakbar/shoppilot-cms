"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { FormSection } from "../components/formParts";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../components/listParts";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { writeDate } from "../lib/local";
import { refreshData, useData } from "../lib/useData";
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

const customerOf = (review: Review) => review.customerName?.trim() || "A customer";
const productOf = (review: Review) => (review.product && typeof review.product === "object" ? review.product : null);
const day = (value?: string | null) => (value ? writeDate(value, { dateStyle: "medium" }) : "");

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

/** Somebody who came from the link in a message may give only stars, and no email. */
const formProblem = (form: ReviewForm, isNew: boolean, isBuyer = false) => {
  if (isNew && !form.product) return "Choose the product this review is about.";
  if (!form.customerName.trim()) return "Write the customer's name.";
  if (!(isBuyer && !form.customerEmail.trim()) && !/^\S+@\S+\.\S+$/.test(form.customerEmail.trim())) return "Write the customer's email, for example name@example.com.";
  if (!isBuyer && !form.comment.trim()) return "Write what the customer said.";
  return "";
};

export default function ReviewsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Reviews />
      </AdminLayout>
    </AuthGuard>
  );
}

function Reviews() {
  const toast = useAdminToast();
  // Null until the address is read: a notification opens this page on the waiting reviews.
  const [tab, setTab] = useState<Tab | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const { data, error, isLoading, mutate } = useData<ReviewListResponse>(tab === null ? null : `/api/reviews?${new URLSearchParams({ page: String(page), limit: "20", ...(tab ? { status: tab } : {}), ...(search ? { search } : {}) })}`);
  const { summary, reviews = [] } = data ?? {};
  const products = useData<{ items: ProductOption[] }>(isAdding ? "/api/products?page=1&limit=100&isActive=true" : null).data?.items ?? [];

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("status") ?? "";
    setTab(asked in statusWords ? (asked as Tab) : "");
    if (window.location.hash === "#create-review") setIsAdding(true);
  }, []);

  // The last review of the last page is gone: go to the page before it.
  useEffect(() => {
    if (data && !data.reviews.length && page > 1) setPage(page - 1);
  }, [data, page]);

  const loadReviews = async () => {
    await mutate();
    void refreshData("/api/reviews?");
  };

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
      toast.error(getApiErrorMessage(changeError, "Unable to change this review"));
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

  const nothing = search
    ? "No review fits this search."
    : { "": "No reviews yet. They come in from your product pages.", pending: "Nothing is waiting for you.", approved: "No review is in your store yet.", rejected: "You have not hidden any review." }[tab ?? ""];

  return (
    <ListPage isNarrow>
      <PageHead title="Reviews" action={<button type="button" aria-expanded={isAdding} onClick={() => setIsAdding(!isAdding)} className="min-h-12 rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-strong transition hover:border-zinc-400">{isAdding ? "Close" : "Add a review"}</button>}>
        What customers say about your products. You choose which ones shoppers see.
        {summary?.total ? ` ${summary.averageRating} out of 5 stars so far.` : ""}
      </PageHead>

      {isAdding ? (
        <FormSection title="Add a review" text="For something a real customer told you, for example on WhatsApp. Ask them first if you may show it.">
          <ReviewFields products={products} onSave={(form) => save(form)} onCancel={() => setIsAdding(false)} />
        </FormSection>
      ) : null}

      <div className="space-y-3">
        <Tabs<Tab> label="Which reviews" value={tab ?? ""} onChange={showTab} tabs={[["", "All", summary?.total], ["pending", "Waiting", summary?.pending], ["approved", "In store", summary?.approved], ["rejected", "Hidden", summary?.rejected]]} />
        <SearchBox
          label="Find a review"
          placeholder="Customer, product or words"
          onSearch={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
      </div>

      <ListState error={error} problem="Your reviews could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!reviews.length} empty={nothing}>
        <ul className={listFrame}>
            {reviews.map((review) => {
              const product = productOf(review);
              const status = statusWords[review.status];
              const isBusy = busyId === review._id;
              if (editingId === review._id) {
                return (
                  <li key={review._id} className="p-5">
                    <h2 className="text-lg font-semibold text-strong">Edit the review of {customerOf(review)}</h2>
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
                  {review.title ? <h2 className="mt-3 break-words text-base font-semibold text-strong">{review.title}</h2> : null}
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
                    {[customerOf(review), review.isBuyer ? "Bought here" : "", product?.name ?? "This product was deleted", day(review.createdAt)].filter(Boolean).join(" · ")}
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
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <p role="img" aria-label={`${rating} out of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => <Star key={star} aria-hidden className={`h-5 w-5 ${star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-zinc-500"}`} />)}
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
    const problem = formProblem(form, !review, review?.isBuyer);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    try {
      await onSave(form);
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Unable to save this review"));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {products ? <Select label="Product" value={form.product} onChange={(value) => update("product", value)} options={[["", "Choose a product"], ...products.map((product): [string, string] => [product._id, product.name])]} /> : null}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-zinc-300">Stars</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} type="button" aria-label={`${star} ${star === 1 ? "star" : "stars"}`} aria-pressed={form.rating === star} onClick={() => update("rating", star)} className="grid h-12 w-12 place-items-center rounded-xl transition hover:bg-zinc-900">
              <Star aria-hidden className={`h-7 w-7 ${star <= form.rating ? "fill-amber-400 text-amber-400" : "text-zinc-500"}`} />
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
