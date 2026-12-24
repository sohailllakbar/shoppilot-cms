import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthField } from "../../components/AuthField";
import { PageBanner } from "../../components/PageBanner";
import { productImage, requestStorefrontApi, type Product, type ProductListResponse, loadStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

type Review = { _id: string; customerName: string; rating: number; title?: string; comment: string; createdAt?: string };
type ProductReviews = { reviews: Review[]; averageRating: number; totalReviews: number; ratingBreakdown: Record<string, number> };

const emptyForm = { customerName: "", customerEmail: "", rating: 5, title: "", comment: "" };
const star = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z";

const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date) : "";
};

export default function ReviewsPage() {
  useDocumentMeta({ title: "Customer reviews" });
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productId, setProductId] = useState("");
  const [data, setData] = useState<ProductReviews | null>(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const selected = products?.find((product) => product._id === productId);

  useEffect(() => {
    const loadProducts = async () => {
      const response = await loadStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", {
        items: [],
        pagination: { page: 1, limit: 100, total: 0, totalPages: 1 }
      });
      setProducts(response.items);
      setProductId(response.items[0]?._id ?? "");
    };
    loadProducts().catch((cause: unknown) => setLoadError(cause instanceof Error ? cause.message : "Unable to load reviews"));
  }, []);

  useEffect(() => {
    if (!productId) return;
    // Ignore a slow answer for a product the shopper has already moved away from.
    let cancelled = false;
    setData(null);
    setLoadError("");
    setSent(false);
    requestStorefrontApi<ProductReviews>(`/api/reviews/product/${productId}?page=1&limit=20`)
      .then((response) => {
        if (!cancelled) setData(response.data ?? null);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setLoadError(cause instanceof Error ? cause.message : "Unable to load reviews");
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      await requestStorefrontApi("/api/reviews", { method: "POST", body: JSON.stringify({ product: productId, ...form }) });
      setSent(true);
      setForm(emptyForm);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit your review");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <PageBanner title="Customer reviews" current="Reviews" />
      <div className="bg-white">
        {products && !products.length ? (
          <p className="px-4 py-16 text-center text-sm text-slate-500">There are no products to review yet.</p>
        ) : (
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
            <section aria-label="Reviews" className="min-w-0">
              <div className="flex items-center gap-3">
                {selected ? (
                  <Link to={`/products/${selected.slug}`} className="h-20 w-16 shrink-0 overflow-hidden bg-slate-100">
                    <img src={productImage(selected)} alt={selected.name} className="h-full w-full object-cover" />
                  </Link>
                ) : <div className="h-20 w-16 shrink-0 bg-slate-100" />}
                <label className="min-w-0 flex-1">
                  <span className="mb-1 block text-sm font-semibold text-slate-700">Product</span>
                  <select value={productId} onChange={(event) => setProductId(event.target.value)} className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:text-sm">
                    {products?.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
                  </select>
                </label>
              </div>

              {loadError ? (
                <p role="alert" className="mt-6 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{loadError}</p>
              ) : !data ? (
                <p role="status" className="py-10 text-center text-sm text-slate-500">Loading reviews...</p>
              ) : !data.totalReviews ? (
                <p className="py-10 text-center text-sm text-slate-500">No reviews for this product yet. Be the first to write one.</p>
              ) : (
                <>
                  <div className="mt-6 flex items-center gap-6 border-y border-slate-200 py-5">
                    <div className="text-center">
                      <p className="text-4xl font-semibold text-slate-950">{data.averageRating.toFixed(1)}</p>
                      <Stars rating={data.averageRating} />
                      <p className="mt-1 text-xs text-slate-500">{data.totalReviews} review{data.totalReviews === 1 ? "" : "s"}</p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      {[5, 4, 3, 2, 1].map((rating) => (
                        <div key={rating} className="flex items-center gap-2 text-xs text-slate-500">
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
                        {review.title ? <h2 className="mt-2 text-sm font-semibold text-slate-950">{review.title}</h2> : null}
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{review.comment}</p>
                        <p className="mt-2 text-xs text-slate-500">{[review.customerName, formatDate(review.createdAt)].filter(Boolean).join(" · ")}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section aria-labelledby="write-review" className="h-fit lg:sticky lg:top-24">
              <h2 id="write-review" className="text-xl font-semibold text-slate-950">Write a review</h2>
              {sent ? (
                <p role="status" ref={(node) => node?.scrollIntoView({ block: "center" })} className="mt-4 bg-emerald-50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-800">Thank you. Your review will appear once the store has approved it.</p>
              ) : (
                <form onSubmit={submit} className="mt-4 space-y-4">
                  <fieldset>
                    <legend className="mb-1 text-sm font-semibold text-slate-700">Your rating</legend>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <label key={rating} className="cursor-pointer rounded-md p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-slate-950">
                          <input type="radio" name="rating" value={rating} checked={form.rating === rating} onChange={() => setForm({ ...form, rating })} className="sr-only" />
                          <span className="sr-only">{rating} star{rating === 1 ? "" : "s"}</span>
                          <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-8 w-8 ${rating <= form.rating ? "fill-amber-400 text-amber-400" : "fill-none text-slate-300"}`} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={star} /></svg>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <AuthField label="Name" autoComplete="name" value={form.customerName} onChange={(customerName) => setForm({ ...form, customerName })} required />
                  <AuthField label="Email" type="email" autoComplete="email" value={form.customerEmail} onChange={(customerEmail) => setForm({ ...form, customerEmail })} required />
                  <p className="!mt-1 text-xs text-slate-500">Your email is never shown to other shoppers.</p>
                  <AuthField label="Title (optional)" value={form.title} onChange={(title) => setForm({ ...form, title })} />
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Your review</span>
                    <textarea required value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} rows={4} className="w-full resize-y rounded-md border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:text-sm" />
                  </label>
                  {error ? <p role="alert" className="bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}
                  <button disabled={isSaving || !productId} className="min-h-12 w-full rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover disabled:bg-slate-300">{isSaving ? "Sending..." : "Submit review"}</button>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex">
      {[1, 2, 3, 4, 5].map((value) => (
        <svg key={value} aria-hidden="true" viewBox="0 0 24 24" className={`h-4 w-4 ${value <= Math.round(rating) ? "fill-amber-400" : "fill-slate-200"}`}><path d={star} /></svg>
      ))}
    </span>
  );
}
