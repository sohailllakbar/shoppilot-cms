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
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-8">
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-sm font-semibold uppercase text-slate-500">Reviews</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Customer product reviews</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">Read real customer feedback and share your experience after shopping your favorite pieces.</p>
            <label className="mt-5 block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Choose product</span>
              <select value={productId} onChange={(event) => setProductId(event.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950">
                {products.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
              </select>
            </label>
          </div>

          {selectedProduct ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex sm:gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={productImage(selectedProduct)} alt={selectedProduct.name} className="aspect-video w-full rounded-lg object-cover sm:h-28 sm:w-28" />
              <div className="mt-3 min-w-0 sm:mt-0">
                <h2 className="font-semibold text-slate-950">{selectedProduct.name}</h2>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">{selectedProduct.shortDescription || "Selected product for reviews."}</p>
                <Link href={`/products/${selectedProduct.slug}`} className="mt-3 inline-flex text-sm font-bold text-slate-950">View product</Link>
              </div>
            </div>
          ) : null}

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">Loading products...</div> : reviews.length ? (
            <div className="space-y-3">
              {reviews.map((review) => (
                <article key={review._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{review.title || "Product review"}</p>
                      <p className="mt-1 text-sm text-slate-500">By {review.customerName}</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">{review.rating}/5</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{review.comment}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No approved reviews for this product yet.</div>
          )}
        </div>

        <form onSubmit={submitReview} className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
          <h2 className="text-lg font-semibold text-slate-950">Write a review</h2>
          <div className="mt-4 space-y-4">
            <Field label="Name" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} required />
            <Field label="Email" type="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} required />
            <Field label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Rating</span>
              <select value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950">
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Comment</span>
              <textarea required value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} rows={5} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-slate-950" />
            </label>
            <Field label="Image URLs, comma separated" value={form.images} onChange={(value) => setForm({ ...form, images: value })} />
          </div>
          {message ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}
          <button disabled={isSaving || !productId} className="mt-5 h-11 w-full rounded-lg bg-slate-950 text-sm font-bold text-white hover:bg-slate-800 disabled:bg-slate-300">{isSaving ? "Submitting..." : "Submit review"}</button>
        </form>
      </section>
    </StorefrontShell>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span><input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950" /></label>;
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-4 rounded-lg border px-4 py-3 text-sm font-semibold ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
