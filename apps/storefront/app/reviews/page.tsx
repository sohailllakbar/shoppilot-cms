"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { StorefrontShell } from "../components/StorefrontHeader";
import { fetchStorefrontApi, productImage, requestStorefrontApi, type Product, type ProductListResponse } from "../lib/storefront";

type Review = {
  _id: string;
  product: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  title: string;
  comment: string;
  images: string[];
  status: string;
  isFeatured: boolean;
  createdAt?: string;
};

export default function ReviewsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [form, setForm] = useState({ customerName: "", customerEmail: "", rating: "5", title: "", comment: "", images: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedProduct = useMemo(() => products.find((product) => product._id === productId), [productId, products]);

  useEffect(() => {
    const loadProducts = async () => {
      const data = await fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", {
        items: [],
        pagination: { page: 1, limit: 100, total: 0, totalPages: 1 }
      });
      setProducts(data.items);
      setProductId(data.items[0]?._id ?? "");
      setIsLoading(false);
    };
    void loadProducts();
  }, []);

  useEffect(() => {
    if (!productId) return;
    const loadReviews = async () => {
      setError("");
      try {
        const response = await requestStorefrontApi<{ items?: Review[]; reviews?: Review[] }>(`/api/reviews/product/${productId}?page=1&limit=20&status=approved`);
        setReviews(response.data?.items ?? response.data?.reviews ?? []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load reviews");
      }
    };
    void loadReviews();
  }, [productId]);

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productId) return;
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await requestStorefrontApi("/api/reviews", {
        method: "POST",
        body: JSON.stringify({
          product: productId,
          customerName: form.customerName,
          customerEmail: form.customerEmail,
          rating: Number(form.rating),
          title: form.title,
          comment: form.comment,
          images: form.images.split(",").map((image) => image.trim()).filter(Boolean),
          status: "pending",
          isFeatured: false
        })
      });
      setMessage("Review submitted for moderation.");
      setForm({ customerName: "", customerEmail: "", rating: "5", title: "", comment: "", images: "" });
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Unable to submit review");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <StorefrontShell label="Reviews">
      <section className="mx-auto grid max-w-[1500px] gap-7 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-8 xl:py-14">
        <div className="min-w-0 space-y-6 sm:space-y-8">
          <div className="overflow-hidden rounded-[2rem] border border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.8),_transparent_36%),white] p-5 shadow-[0_24px_70px_-42px_rgba(15,23,42,0.45)] sm:p-8 lg:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Reviews</p>
            <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">Customer product reviews</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">Read real customer feedback and share your experience after shopping your favorite pieces.</p>
            <label className="mt-7 block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Choose product</span>
              <select value={productId} onChange={(event) => setProductId(event.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                {products.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
              </select>
            </label>
          </div>

          {selectedProduct ? (
            <div className="rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-4 shadow-[0_18px_48px_-40px_rgba(15,23,42,0.45)] sm:flex sm:items-center sm:gap-5 sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={productImage(selectedProduct)} alt={selectedProduct.name} className="aspect-[4/3] w-full rounded-2xl bg-slate-100 object-cover sm:h-32 sm:w-32 sm:shrink-0" />
              <div className="mt-4 min-w-0 sm:mt-0">
                <h2 className="text-lg font-semibold tracking-tight text-slate-950">{selectedProduct.name}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{selectedProduct.shortDescription || "Selected product for reviews."}</p>
                <Link href={`/products/${selectedProduct.slug}`} className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl border border-[#ddd3c5] bg-white px-4 py-2 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">View product</Link>
              </div>
            </div>
          ) : null}

          {isLoading ? <div className="rounded-3xl border border-[#e8dfd2] bg-white p-10 text-center text-sm font-semibold text-slate-500 shadow-[0_18px_48px_-42px_rgba(15,23,42,0.4)] sm:p-14">Loading products...</div> : reviews.length ? (
            <div className="space-y-4">
              {reviews.map((review) => (
                <article key={review._id} className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_48px_-42px_rgba(15,23,42,0.42)] sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{review.title || "Product review"}</p>
                      <p className="mt-1 text-sm text-slate-500">By {review.customerName}</p>
                    </div>
                    <span className="whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">Rating {review.rating}/5</span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{review.comment}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#d8cdbf] bg-[#fbfaf8] px-5 py-12 text-center text-sm leading-7 text-slate-600 shadow-[0_18px_48px_-44px_rgba(15,23,42,0.35)] sm:px-8 sm:py-16">No approved reviews for this product yet.</div>
          )}
        </div>

        <form onSubmit={submitReview} className="h-fit rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.5)] sm:p-7 xl:sticky xl:top-24">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Write a review</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Share helpful details about fit, quality, and your overall experience. Reviews are published after moderation.</p>
          <div className="mt-6 space-y-4">
            <Field label="Name" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} required />
            <Field label="Email" type="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} required />
            <Field label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Rating</span>
              <select value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Comment</span>
              <textarea required value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} rows={5} className="w-full resize-y rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            </label>
            <Field label="Image URLs, comma separated" value={form.images} onChange={(value) => setForm({ ...form, images: value })} />
          </div>
          {message ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}
          <button disabled={isSaving || !productId} className="mt-6 min-h-12 w-full rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 disabled:cursor-not-allowed disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none">{isSaving ? "Submitting..." : "Submit review"}</button>
        </form>
      </section>
    </StorefrontShell>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span><input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" /></label>;
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
