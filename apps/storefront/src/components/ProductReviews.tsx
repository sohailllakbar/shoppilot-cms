import { useEffect, useState, type FormEvent } from "react";
import { fetchStorefrontApi, loadStorefrontApi, requestStorefrontApi } from "../lib/storefront";
import { StorePhoto } from "./StorePhoto";
import { Notice, TextField } from "./TextField";

type Review = { _id: string; customerName: string; rating: number; title?: string; comment: string; images?: string[]; createdAt?: string };
type ReviewsAnswer = { reviews: Review[]; averageRating: number; totalReviews: number; ratingBreakdown: Record<string, number> };

const pageSize = 10;
const emptyForm = { customerName: "", customerEmail: "", rating: 0, title: "", comment: "" };
const noReviews: ReviewsAnswer = { reviews: [], averageRating: 0, totalReviews: 0, ratingBreakdown: {} };
const star = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z";
const reviewsPath = (productId: string, page = 1) => `/api/reviews/product/${productId}?page=${page}&limit=${pageSize}`;
const countLabel = (count: number) => `${count} review${count === 1 ? "" : "s"}`;

const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date) : "";
};

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex">
      {[1, 2, 3, 4, 5].map((value) => (
        <svg key={value} aria-hidden="true" viewBox="0 0 24 24" className={`h-4 w-4 ${value <= Math.round(rating) ? "fill-amber-400" : "fill-slate-200"}`}><path d={star} /></svg>
      ))}
    </span>
  );
}

/** The stars under a product's name. Shows nothing until the product has an approved review. */
export function ProductRating({ productId }: { productId: string }) {
  const [data, setData] = useState(noReviews);

  useEffect(() => {
    let cancelled = false;
    setData(noReviews);
    // The same address as the list below, so the two share one request.
    void fetchStorefrontApi(reviewsPath(productId), noReviews).then((answer) => {
      if (!cancelled) setData(answer);
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (!data.totalReviews) return null;
  return (
    <a href="#reviews" className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm text-slate-600 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
      <Stars rating={data.averageRating} />
      <span><span className="font-medium text-slate-950">{data.averageRating.toFixed(1)}</span> <span className="underline underline-offset-4">{countLabel(data.totalReviews)}</span></span>
    </a>
  );
}

/** A product's approved reviews, with the form to write one. Give it the product's id as `key`. */
export function ProductReviews({ productId, formOpen = false }: { productId: string; formOpen?: boolean }) {
  const [data, setData] = useState<ReviewsAnswer | null>(null);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isWriting, setIsWriting] = useState(formOpen);

  useEffect(() => {
    let cancelled = false;
    loadStorefrontApi(reviewsPath(productId), noReviews)
      .then((answer) => {
        if (!cancelled) setData(answer);
      })
      .catch(() => {
        if (!cancelled) setLoadError("We could not load the reviews just now. Please try again in a moment.");
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const showMore = async () => {
    setIsLoadingMore(true);
    setLoadError("");
    try {
      const next = await loadStorefrontApi(reviewsPath(productId, page + 1), noReviews);
      // A review approved in the meantime moves the others down, so one can arrive twice.
      setData((current) => current && { ...current, reviews: [...current.reviews, ...next.reviews.filter((review) => !current.reviews.some((shown) => shown._id === review._id))] });
      setPage(page + 1);
    } catch {
      setLoadError("We could not load more reviews just now. Please try again in a moment.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
      <div className="min-w-0">
        {!data ? (
          loadError ? null : <p role="status" className="py-6 text-sm text-slate-600">Loading the reviews…</p>
        ) : !data.totalReviews ? (
          <p className="py-2 text-[15px] leading-6 text-slate-600">No reviews yet. Be the first to write one.</p>
        ) : (
          <>
            <div className="flex items-center gap-6 border-y border-slate-200 py-5">
              <div className="text-center">
                <p className="heading text-[2.75rem] leading-none">{data.averageRating.toFixed(1)}</p>
                <Stars rating={data.averageRating} />
                <p className="mt-1 text-xs text-slate-600">{countLabel(data.totalReviews)}</p>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <div key={rating} className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="w-3 text-right">{rating}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="block h-full bg-accent" style={{ width: `${((data.ratingBreakdown[rating] ?? 0) / data.totalReviews) * 100}%` }} />
                    </span>
                    <span className="w-6">{data.ratingBreakdown[rating] ?? 0}</span>
                  </div>
                ))}
              </div>
            </div>
            <ul>
              {data.reviews.map((review) => (
                <li key={review._id} className="border-b border-slate-200 py-5">
                  <Stars rating={review.rating} />
                  {review.title ? <h3 className="mt-2 text-[15px] font-medium text-slate-950">{review.title}</h3> : null}
                  <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-700">{review.comment}</p>
                  {review.images?.length ? (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {review.images.map((image, index) => (
                        <li key={image}>
                          <a href={image} target="_blank" rel="noopener noreferrer" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
                            <StorePhoto src={image} alt={`Photo ${index + 1} from ${review.customerName}`} loading="lazy" className="h-24 w-20 object-cover" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="mt-2 text-sm text-slate-600">{[review.customerName, formatDate(review.createdAt)].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
            {page * pageSize < data.totalReviews ? (
              <button type="button" onClick={() => void showMore()} disabled={isLoadingMore} className="btn btn-outline mt-6 w-full sm:w-auto">{isLoadingMore ? "Loading…" : "Show more reviews"}</button>
            ) : null}
          </>
        )}
        {loadError ? <div className="mt-4"><Notice tone="bad">{loadError}</Notice></div> : null}
      </div>

      <div className="h-fit lg:sticky lg:top-[calc(var(--header-height,5rem)+1.5rem)]">
        {isWriting ? (
          <ReviewForm productId={productId} />
        ) : (
          <button type="button" onClick={() => setIsWriting(true)} className="btn btn-outline w-full">Write a review</button>
        )}
      </div>
    </div>
  );
}

function ReviewForm({ productId }: { productId: string }) {
  const [form, setForm] = useState(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.rating) {
      setError("Please choose how many stars you give.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await requestStorefrontApi("/api/reviews", { method: "POST", body: JSON.stringify({ product: productId, ...form }) });
      setSent(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We could not send your review. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (sent) {
    return <p role="status" ref={(node) => node?.scrollIntoView({ block: "center" })} className="rounded-box bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">Thank you. Your review will appear once the store has approved it.</p>;
  }

  return (
    <form onSubmit={submit} aria-label="Write a review" className="space-y-3">
      <h3 className="heading text-xl">Write a review</h3>
      <fieldset>
        <legend className="mb-1 text-[15px] text-slate-950">Your rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((rating) => (
            <label key={rating} className="relative cursor-pointer rounded-control p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-slate-950">
              <input type="radio" name="rating" value={rating} checked={form.rating === rating} onChange={() => setForm({ ...form, rating })} className="sr-only" />
              <span className="sr-only">{rating} star{rating === 1 ? "" : "s"}</span>
              <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-8 w-8 ${rating <= form.rating ? "fill-amber-400 text-amber-400" : "fill-none text-slate-500"}`} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={star} /></svg>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField label="Name" autoComplete="name" value={form.customerName} onChange={(customerName) => setForm({ ...form, customerName })} required />
      <TextField label="Email" type="email" autoComplete="email" value={form.customerEmail} onChange={(customerEmail) => setForm({ ...form, customerEmail })} hint="Other shoppers never see it." required />
      <TextField label="Title (optional)" value={form.title} onChange={(title) => setForm({ ...form, title })} />
      <TextField label="Your review" value={form.comment} onChange={(comment) => setForm({ ...form, comment })} rows={4} missing="Please write a few words about it." required />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <button disabled={isSaving} className="btn btn-primary w-full">{isSaving ? "Sending…" : "Send my review"}</button>
    </form>
  );
}
