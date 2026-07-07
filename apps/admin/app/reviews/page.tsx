// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import type { Review, ReviewDetailResponse, ReviewListResponse, ReviewStatus } from "./types";

// const statusOptions: ReviewStatus[] = ["pending", "approved", "rejected"];

// const statusStyles: Record<ReviewStatus, string> = {
//   pending: "bg-amber-50 text-amber-700 ring-amber-200",
//   approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
//   rejected: "bg-red-50 text-red-700 ring-red-200"
// };

// const emptyForm = {
//   product: "",
//   customerName: "",
//   customerEmail: "",
//   rating: "5",
//   title: "",
//   comment: "",
//   images: "",
//   isFeatured: false
// };

// type ReviewForm = typeof emptyForm;

// type ProductOption = {
//   _id: string;
//   name: string;
//   slug?: string;
//   images?: string[];
// };

// type ProductListResponse = {
//   items: ProductOption[];
// };

// const safeText = (value: string | null | undefined, fallback: string) => {
//   const trimmed = value?.trim();
//   return trimmed ? trimmed : fallback;
// };

// const safeImages = (review: Review) => (Array.isArray(review.images) ? review.images.filter(Boolean) : []);

// const safeRating = (value: number) => {
//   if (!Number.isFinite(value)) return 0;
//   return Math.min(5, Math.max(0, value));
// };

// const formatDate = (value?: string | null) => {
//   if (!value) return "Date unavailable";
//   const date = new Date(value);
//   if (Number.isNaN(date.getTime())) return "Date unavailable";
//   return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
// };

// const productName = (product: Review["product"]) => {
//   if (!product) return "Product unavailable";
//   if (typeof product === "string") return product || "Product unavailable";
//   return product.name || product.slug || product._id || "Product unavailable";
// };

// const productImage = (product: Review["product"]) => {
//   if (!product || typeof product === "string") return "";
//   return product.images?.[0] ?? "";
// };

// const reviewInitials = (review: Review) => safeText(review.customerName || review.title, "RV").slice(0, 2).toUpperCase();
// const productInitials = (product: Review["product"]) => productName(product).slice(0, 2).toUpperCase();

// const splitImages = (value: string) =>
//   value
//     .split(",")
//     .map((item) => item.trim())
//     .filter(Boolean);

// const readRating = (value: string) => {
//   const rating = Number(value);
//   if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
//     throw new Error("Rating must be between 1 and 5.");
//   }
//   return rating;
// };

// const validateImageUrls = (value: string) => {
//   const images = splitImages(value);
//   for (const image of images) {
//     try {
//       const url = new URL(image);
//       if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid protocol");
//     } catch {
//       throw new Error("Image URLs must be valid http or https links.");
//     }
//   }
//   return images;
// };

// const payloadFromForm = (form: ReviewForm, { requireProduct }: { requireProduct: boolean }) => {
//   const product = form.product.trim();
//   const customerName = form.customerName.trim();
//   const customerEmail = form.customerEmail.trim().toLowerCase();
//   const title = form.title.trim();
//   const comment = form.comment.trim();

//   if (requireProduct && !product) throw new Error("Choose the reviewed product.");
//   if (!customerName) throw new Error("Customer name is required.");
//   if (!customerEmail) throw new Error("Customer email is required.");
//   if (!comment) throw new Error("Customer feedback is required.");

//   return {
//     ...(requireProduct ? { product } : {}),
//     customerName,
//     customerEmail,
//     rating: readRating(form.rating),
//     title,
//     comment,
//     images: validateImageUrls(form.images),
//     isFeatured: form.isFeatured
//   };
// };

// const formFromReview = (review: Review): ReviewForm => ({
//   product: typeof review.product === "string" ? review.product : review.product?._id ?? "",
//   customerName: safeText(review.customerName, ""),
//   customerEmail: safeText(review.customerEmail, ""),
//   rating: String(safeRating(review.rating) || 5),
//   title: safeText(review.title, ""),
//   comment: safeText(review.comment, ""),
//   images: safeImages(review).join(", "),
//   isFeatured: Boolean(review.isFeatured)
// });

// export default function ReviewsPage() {
//   const [reviews, setReviews] = useState<Review[]>([]);
//   const [products, setProducts] = useState<ProductOption[]>([]);
//   const [search, setSearch] = useState("");
//   const [appliedSearch, setAppliedSearch] = useState("");
//   const [status, setStatus] = useState("");
//   const [page, setPage] = useState(1);
//   const [pageSize, setPageSize] = useState(10);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalReviews, setTotalReviews] = useState(0);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [deletingId, setDeletingId] = useState("");
//   const [statusUpdatingId, setStatusUpdatingId] = useState("");
//   const [editingId, setEditingId] = useState("");
//   const [showCreate, setShowCreate] = useState(false);
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [editForm, setEditForm] = useState<ReviewForm>(emptyForm);
//   const [createForm, setCreateForm] = useState<ReviewForm>(emptyForm);

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
//     if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
//     if (status) params.set("status", status);
//     return params.toString();
//   }, [page, pageSize, appliedSearch, status]);

//   const loadReviews = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<ReviewListResponse>(`/api/reviews?${query}`);
//       setReviews(response.data?.reviews ?? []);
//       setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
//       setTotalReviews(response.data?.pagination.total ?? 0);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load reviews");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const loadProducts = async () => {
//     try {
//       const response = await apiFetch<ProductListResponse>("/api/products?page=1&limit=100&isActive=true");
//       setProducts(response.data?.items ?? []);
//     } catch {
//       setProducts([]);
//     }
//   };

//   useEffect(() => {
//     void loadReviews();
//   }, [query]);

//   useEffect(() => {
//     void loadProducts();
//     if (window.location.hash === "#create-review") setShowCreate(true);
//   }, []);

//   const updateEditForm = (field: keyof ReviewForm, value: string | boolean) => {
//     setEditForm((current) => ({ ...current, [field]: value }));
//   };

//   const updateCreateForm = (field: keyof ReviewForm, value: string | boolean) => {
//     setCreateForm((current) => ({ ...current, [field]: value }));
//   };

//   const createReview = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<ReviewDetailResponse>("/api/reviews", {
//         method: "POST",
//         body: JSON.stringify(payloadFromForm(createForm, { requireProduct: true }))
//       });
//       setCreateForm(emptyForm);
//       setShowCreate(false);
//       setStatus("");
//       setPage(1);
//       setMessage("Review created. Approve it and keep Featured on to show it as a testimonial.");
//       await loadReviews();
//     } catch (createError) {
//       setError(createError instanceof Error ? createError.message : "Unable to create review");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const beginEdit = (review: Review) => {
//     setEditingId(review._id);
//     setMessage("");
//     setError("");
//     setEditForm(formFromReview(review));
//   };

//   const saveReview = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     if (!editingId) return;

//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<ReviewDetailResponse>(`/api/reviews/${editingId}`, {
//         method: "PATCH",
//         body: JSON.stringify(payloadFromForm(editForm, { requireProduct: false }))
//       });
//       setEditingId("");
//       setMessage("Review updated successfully.");
//       await loadReviews();
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to update review");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const updateStatus = async (review: Review, nextStatus: ReviewStatus) => {
//     if (review.status === nextStatus || statusUpdatingId) return;
//     setMessage("");
//     setError("");
//     setStatusUpdatingId(review._id);
//     try {
//       await apiFetch<ReviewDetailResponse>(`/api/reviews/${review._id}/status`, {
//         method: "PATCH",
//         body: JSON.stringify({ status: nextStatus })
//       });
//       setMessage(`Review marked ${nextStatus}.`);
//       await loadReviews();
//     } catch (statusError) {
//       setError(statusError instanceof Error ? statusError.message : "Unable to update review status");
//     } finally {
//       setStatusUpdatingId("");
//     }
//   };

//   const deleteReview = async (review: Review) => {
//     const confirmed = window.confirm(`Delete review from ${safeText(review.customerName, "this customer")}?`);
//     if (!confirmed) return;

//     setDeletingId(review._id);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch(`/api/reviews/${review._id}`, { method: "DELETE" });
//       setMessage("Review deleted successfully.");
//       if (reviews.length === 1 && page > 1) {
//         setPage((value) => Math.max(1, value - 1));
//       } else {
//         await loadReviews();
//       }
//     } catch (deleteError) {
//       setError(deleteError instanceof Error ? deleteError.message : "Unable to delete review");
//     } finally {
//       setDeletingId("");
//     }
//   };

//   const pendingOnPage = reviews.filter((review) => review.status === "pending").length;
//   const approvedOnPage = reviews.filter((review) => review.status === "approved").length;
//   const featuredOnPage = reviews.filter((review) => review.isFeatured).length;

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-[1500px] space-y-6">
//           <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//             <div className="grid gap-6 p-5 lg:grid-cols-[1fr_auto] lg:items-center lg:p-6">
//               <div>
//                 <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Reviews & testimonials</p>
//                 <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Customer Voice Desk</h1>
//                 <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
//                   Moderate product reviews, approve customer feedback, and choose which real quotes become storefront testimonials.
//                 </p>
//                 <div className="mt-4 grid max-w-3xl gap-2 sm:grid-cols-3">
//                   <GuideStep value="1" label="Read feedback text" />
//                   <GuideStep value="2" label="Approve genuine reviews" />
//                   <GuideStep value="3" label="Feature best testimonials" />
//                 </div>
//               </div>
//               <div className="flex flex-wrap gap-2">
//               <button type="button" onClick={() => setShowCreate((value) => !value)} className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-slate-800">
//                   {showCreate ? "Close Create Review" : "Create Review"}
//                 </button>
//                 <Link href="/page-builder/home" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm transition hover:bg-slate-50">
//                   Website builder
//                 </Link>
//                 <Link href="/dashboard" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm transition hover:bg-slate-50">
//                   Dashboard
//                 </Link>
//               </div>
//             </div>
//             <div className="grid border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 xl:grid-cols-4">
//               <SummaryCard label="Total reviews" value={String(totalReviews)} hint="All matching records" />
//               <SummaryCard label="Pending" value={String(pendingOnPage)} hint="Need moderation" tone="amber" />
//               <SummaryCard label="Approved" value={String(approvedOnPage)} hint="Allowed for public use" tone="emerald" />
//               <SummaryCard label="Featured" value={String(featuredOnPage)} hint="Shown as testimonials" />
//             </div>
//           </section>

//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{message}</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div> : null}

//           {showCreate ? (
//             <section id="create-review" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:p-6">
//               <div className="flex flex-col gap-1 border-b border-slate-100 pb-4">
//                 <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Create testimonial source</p>
//                 <h2 className="text-xl font-black text-slate-950">Add a customer review</h2>
//                 <p className="max-w-3xl text-sm leading-6 text-slate-500">
//                   Create a real-looking client demo review, then approve and feature it to make it appear in the Home testimonials section.
//                 </p>
//               </div>
//               <form className="mt-5 space-y-4" onSubmit={createReview}>
//                 <div className="grid gap-4 lg:grid-cols-4">
//                   <label className="block lg:col-span-2">
//                     <span className="mb-2 block text-sm font-black text-slate-700">Reviewed product</span>
//                     <select value={createForm.product} onChange={(event) => updateCreateForm("product", event.target.value)} required className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
//                       <option value="">Choose product</option>
//                       {products.map((product) => (
//                         <option key={product._id} value={product._id}>
//                           {product.name}
//                         </option>
//                       ))}
//                     </select>
//                   </label>
//                   <Input label="Customer name" value={createForm.customerName} onChange={(value) => updateCreateForm("customerName", value)} />
//                   <Input label="Customer email" type="email" value={createForm.customerEmail} onChange={(value) => updateCreateForm("customerEmail", value)} />
//                 </div>
//                 <div className="grid gap-4 lg:grid-cols-[120px_1fr]">
//                   <Input label="Rating" value={createForm.rating} onChange={(value) => updateCreateForm("rating", value)} type="number" min="1" max="5" />
//                   <Input label="Review title" value={createForm.title} onChange={(value) => updateCreateForm("title", value)} placeholder="Beautiful quality and fast delivery" />
//                 </div>
//                 <Textarea label="Customer feedback" value={createForm.comment} onChange={(value) => updateCreateForm("comment", value)} />
//                 <Input label="Image URLs, comma separated" value={createForm.images} onChange={(value) => updateCreateForm("images", value)} helper="Optional. Use customer or product image URLs for stronger testimonial cards." />
//                 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//                   <Checkbox label="Feature as testimonial after approval" checked={createForm.isFeatured} onChange={(value) => updateCreateForm("isFeatured", value)} />
//                   <div className="flex flex-wrap gap-2">
//                     <button type="submit" disabled={isSaving} className="h-11 rounded-xl bg-slate-950 px-5 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                       {isSaving ? "Creating..." : "Create Review"}
//                     </button>
//                     <button type="button" onClick={() => setShowCreate(false)} className="h-11 rounded-xl border border-slate-300 bg-white px-5 text-sm font-black text-slate-700 transition hover:bg-slate-50">
//                       Cancel
//                     </button>
//                   </div>
//                 </div>
//               </form>
//             </section>
//           ) : null}

//           <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//             <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
//               <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
//                 <span className="font-bold">Show</span>
//                 <select
//                   value={pageSize}
//                   onChange={(event) => {
//                     setPageSize(Number(event.target.value));
//                     setPage(1);
//                   }}
//                   className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                 >
//                   {[10, 25, 50].map((size) => (
//                     <option key={size} value={size}>
//                       {size}
//                     </option>
//                   ))}
//                 </select>
//                 <span className="font-bold">entries</span>
//                 <select
//                   value={status}
//                   onChange={(event) => {
//                     setStatus(event.target.value);
//                     setPage(1);
//                   }}
//                   className="ml-0 h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold capitalize outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:ml-3"
//                 >
//                   <option value="">All statuses</option>
//                   {statusOptions.map((option) => (
//                     <option key={option} value={option}>
//                       {option}
//                     </option>
//                   ))}
//                 </select>
//               </div>
//               <label className="flex w-full items-center gap-2 lg:w-[380px]">
//                 <span className="shrink-0 text-sm font-black text-slate-800">Search:</span>
//                 <form
//                   className="flex min-w-0 flex-1 gap-2"
//                   onSubmit={(event) => {
//                     event.preventDefault();
//                     setAppliedSearch(search.trim());
//                     setPage(1);
//                   }}
//                 >
//                   <input
//                     value={search}
//                     onChange={(event) => setSearch(event.target.value)}
//                     placeholder="Type to search reviews..."
//                     className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                   />
//                   <button type="submit" className="h-10 rounded-lg bg-slate-950 px-3 text-xs font-black text-white transition hover:bg-slate-800">
//                     Go
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => {
//                       setSearch("");
//                       setAppliedSearch("");
//                       setStatus("");
//                       setPage(1);
//                     }}
//                     className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-black text-slate-700 transition hover:bg-slate-50"
//                   >
//                     Clear
//                   </button>
//                 </form>
//               </label>
//             </div>

//             <div className="overflow-x-auto p-4">
//               <table className="min-w-[1120px] w-full border-collapse text-left text-sm">
//                 <thead>
//                   <tr className="border border-slate-300 bg-slate-50 text-xs font-black uppercase tracking-wide text-slate-700">
//                     <th className="w-[92px] border border-slate-300 px-3 py-3 text-center">Image</th>
//                     <th className="w-[300px] border border-slate-300 px-3 py-3">Feedback / Customer</th>
//                     <th className="w-[220px] border border-slate-300 px-3 py-3">Product</th>
//                     <th className="w-[120px] border border-slate-300 px-3 py-3 text-center">Rating</th>
//                     <th className="w-[130px] border border-slate-300 px-3 py-3 text-center">Status</th>
//                     <th className="w-[120px] border border-slate-300 px-3 py-3 text-center">Featured</th>
//                     <th className="w-[130px] border border-slate-300 px-3 py-3">Date</th>
//                     <th className="w-[190px] border border-slate-300 px-3 py-3 text-center">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {isLoading ? (
//                     <tr>
//                       <td className="border border-slate-300 px-4 py-10 text-center font-bold text-slate-500" colSpan={8}>
//                         Loading reviews...
//                       </td>
//                     </tr>
//                   ) : reviews.length ? (
//                     reviews.map((review, index) => (
//                       <ReviewRow
//                         key={review._id}
//                         review={review}
//                         rowIndex={index}
//                         editingId={editingId}
//                         editForm={editForm}
//                         isSaving={isSaving}
//                         deletingId={deletingId}
//                         statusUpdatingId={statusUpdatingId}
//                         onBeginEdit={beginEdit}
//                         onCancelEdit={() => setEditingId("")}
//                         onDelete={deleteReview}
//                         onSave={saveReview}
//                         onStatusChange={updateStatus}
//                         onEditFormChange={updateEditForm}
//                       />
//                     ))
//                   ) : (
//                     <tr>
//                       <td className="border border-slate-300 px-4 py-12 text-center" colSpan={8}>
//                         <p className="text-base font-black text-slate-950">No reviews found</p>
//                         <p className="mt-2 text-sm text-slate-500">Try clearing the filter or wait for new customer reviews.</p>
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
//               <p className="text-sm font-medium text-slate-500">
//                 Page {page} of {totalPages}. Featured on this page: {featuredOnPage}
//               </p>
//               <div className="flex gap-2">
//                 <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
//                   Previous
//                 </button>
//                 <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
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

// function ReviewRow({
//   review,
//   rowIndex,
//   editingId,
//   editForm,
//   isSaving,
//   deletingId,
//   statusUpdatingId,
//   onBeginEdit,
//   onCancelEdit,
//   onDelete,
//   onSave,
//   onStatusChange,
//   onEditFormChange
// }: {
//   review: Review;
//   rowIndex: number;
//   editingId: string;
//   editForm: ReviewForm;
//   isSaving: boolean;
//   deletingId: string;
//   statusUpdatingId: string;
//   onBeginEdit: (review: Review) => void;
//   onCancelEdit: () => void;
//   onDelete: (review: Review) => void;
//   onSave: (event: FormEvent<HTMLFormElement>) => void;
//   onStatusChange: (review: Review, nextStatus: ReviewStatus) => void;
//   onEditFormChange: (field: keyof ReviewForm, value: string | boolean) => void;
// }) {
//   const images = safeImages(review);
//   const rating = safeRating(review.rating);
//   const title = safeText(review.title, "Untitled review");
//   const customerName = safeText(review.customerName, "Unknown customer");
//   const customerEmail = safeText(review.customerEmail, "No email");
//   const comment = safeText(review.comment, "No comment provided.");
//   const rowBackground = rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50/70";

//   if (editingId === review._id) {
//     return (
//       <tr className="bg-slate-50">
//         <td className="border border-slate-300 p-4" colSpan={8}>
//           <form className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm" onSubmit={onSave}>
//             <div className="grid gap-3 lg:grid-cols-4">
//               <Input label="Customer name" value={editForm.customerName} onChange={(value) => onEditFormChange("customerName", value)} />
//               <Input label="Customer email" value={editForm.customerEmail} onChange={(value) => onEditFormChange("customerEmail", value)} />
//               <Input label="Rating" value={editForm.rating} onChange={(value) => onEditFormChange("rating", value)} type="number" min="1" max="5" />
//               <Input label="Review title" value={editForm.title} onChange={(value) => onEditFormChange("title", value)} />
//             </div>
//             <Textarea label="Customer comment" value={editForm.comment} onChange={(value) => onEditFormChange("comment", value)} />
//             <Input label="Image URLs, comma separated" value={editForm.images} onChange={(value) => onEditFormChange("images", value)} helper="Use clean product or customer images. Broken image URLs are hidden automatically." />
//             <div className="flex flex-wrap items-center gap-3">
//               <Checkbox label="Feature as testimonial" checked={editForm.isFeatured} onChange={(value) => onEditFormChange("isFeatured", value)} />
//               <button type="submit" disabled={isSaving} className="h-11 rounded-xl bg-slate-950 px-5 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                 {isSaving ? "Saving..." : "Save review"}
//               </button>
//               <button type="button" onClick={onCancelEdit} className="h-11 rounded-xl border border-slate-300 bg-white px-5 text-sm font-black text-slate-700 transition hover:bg-slate-50">
//                 Cancel
//               </button>
//             </div>
//           </form>
//         </td>
//       </tr>
//     );
//   }

//   return (
//     <tr className={`${rowBackground} align-middle transition hover:bg-slate-100`}>
//       <td className="border border-slate-300 px-3 py-3 text-center">
//         <div className="flex justify-center">
//           <ImageThumb src={images[0] ?? ""} alt={title} fallback={reviewInitials(review)} size="large" />
//         </div>
//       </td>
//       <td className="border border-slate-300 px-3 py-3">
//         <div className="max-w-[330px]">
//           <div className="flex flex-wrap items-center gap-2">
//             <p className="font-black leading-5 text-slate-950">{title}</p>
//             {images.length > 1 ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">{images.length} images</span> : null}
//           </div>
//           <p className="mt-1 text-sm font-bold text-slate-700">{customerName}</p>
//           <p className="mt-0.5 text-xs text-slate-500">{customerEmail}</p>
//           <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{comment}</p>
//         </div>
//       </td>
//       <td className="border border-slate-300 px-3 py-3">
//         <div className="flex items-center gap-3">
//           <ImageThumb src={productImage(review.product)} alt={productName(review.product)} fallback={productInitials(review.product)} size="small" />
//           <div className="min-w-0">
//             <p className="max-w-[150px] truncate font-bold text-slate-950">{productName(review.product)}</p>
//             <p className="mt-1 text-xs text-slate-500">Reviewed product</p>
//           </div>
//         </div>
//       </td>
//       <td className="border border-slate-300 px-3 py-3 text-center">
//         <p className="font-black text-slate-950">{rating}/5</p>
//         <div className="mx-auto mt-2 h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
//           <div className="h-full rounded-full bg-amber-400" style={{ width: `${(rating / 5) * 100}%` }} />
//         </div>
//       </td>
//       <td className="border border-slate-300 px-3 py-3 text-center">
//         <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-black capitalize ring-1 ${statusStyles[review.status]}`}>
//           {review.status}
//         </span>
//       </td>
//       <td className="border border-slate-300 px-3 py-3 text-center">
//         <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-black ${review.isFeatured ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-600"}`}>
//           {review.isFeatured ? "Yes" : "No"}
//         </span>
//       </td>
//       <td className="border border-slate-300 px-3 py-3 text-sm font-medium text-slate-600">{formatDate(review.createdAt)}</td>
//       <td className="border border-slate-300 px-3 py-3">
//         <div className="flex flex-col gap-2">
//           <select
//             value={review.status}
//             disabled={statusUpdatingId === review._id}
//             onChange={(event) => void onStatusChange(review, event.target.value as ReviewStatus)}
//             className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold capitalize text-slate-700 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 disabled:cursor-not-allowed disabled:opacity-60"
//           >
//             {statusOptions.map((option) => (
//               <option key={option} value={option}>
//                 {option}
//               </option>
//             ))}
//           </select>
//           <div className="grid grid-cols-2 gap-2">
//             <button type="button" onClick={() => onBeginEdit(review)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-50">
//               Edit
//             </button>
//             <button
//               type="button"
//               disabled={deletingId === review._id}
//               onClick={() => void onDelete(review)}
//               className="rounded-lg border border-red-200 bg-white px-2 py-2 text-xs font-black text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
//             >
//               {deletingId === review._id ? "..." : "Delete"}
//             </button>
//           </div>
//         </div>
//       </td>
//     </tr>
//   );
// }

// function GuideStep({ value, label }: { value: string; label: string }) {
//   return (
//     <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
//       <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-black text-white">{value}</span>
//       <span className="text-xs font-black text-slate-700">{label}</span>
//     </div>
//   );
// }

// function SummaryCard({ label, value, hint, tone = "slate" }: { label: string; value: string; hint: string; tone?: "slate" | "amber" | "emerald" }) {
//   const toneClass = {
//     slate: "bg-white",
//     amber: "bg-amber-50/70",
//     emerald: "bg-emerald-50/70"
//   }[tone];

//   return (
//     <article className={`border border-slate-200 p-4 ${toneClass}`}>
//       <p className="text-xs font-black uppercase tracking-wide text-slate-400">{label}</p>
//       <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
//       <p className="mt-1 text-xs font-semibold text-slate-500">{hint}</p>
//     </article>
//   );
// }

// function ImageThumb({ src, alt, fallback, size }: { src: string; alt: string; fallback: string; size: "small" | "large" }) {
//   const [hasError, setHasError] = useState(false);
//   const sizeClass = size === "large" ? "h-20 w-16 sm:h-24 sm:w-20" : "h-12 w-12";

//   return (
//     <div className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-xs font-black text-slate-500`}>
//       {src && !hasError ? (
//         // eslint-disable-next-line @next/next/no-img-element
//         <img src={src} alt={alt} onError={() => setHasError(true)} className="h-full w-full object-cover" />
//       ) : (
//         fallback
//       )}
//     </div>
//   );
// }

// function Input({
//   label,
//   value,
//   onChange,
//   type = "text",
//   helper,
//   placeholder,
//   min,
//   max
// }: {
//   label: string;
//   value: string;
//   onChange: (value: string) => void;
//   type?: string;
//   helper?: string;
//   placeholder?: string;
//   min?: string;
//   max?: string;
// }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-black text-slate-700">{label}</span>
//       <input
//         type={type}
//         min={min}
//         max={max}
//         value={value}
//         placeholder={placeholder}
//         onChange={(event) => onChange(event.target.value)}
//         className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//       {helper ? <span className="mt-1 block text-xs font-medium leading-5 text-slate-500">{helper}</span> : null}
//     </label>
//   );
// }

// function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-black text-slate-700">{label}</span>
//       <textarea
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         rows={4}
//         className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }

// function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
//   return (
//     <label className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-black text-slate-700">
//       <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//       {label}
//     </label>
//   );
// }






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
  isFeatured: false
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

const safeImages = (review: Review) => (Array.isArray(review.images) ? review.images.filter(Boolean) : []);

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

const reviewInitials = (review: Review) => safeText(review.customerName || review.title, "RV").slice(0, 2).toUpperCase();
const productInitials = (product: Review["product"]) => productName(product).slice(0, 2).toUpperCase();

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
    isFeatured: form.isFeatured
  };
};

const formFromReview = (review: Review): ReviewForm => ({
  product: typeof review.product === "string" ? review.product : review.product?._id ?? "",
  customerName: safeText(review.customerName, ""),
  customerEmail: safeText(review.customerEmail, ""),
  rating: String(safeRating(review.rating) || 5),
  title: safeText(review.title, ""),
  comment: safeText(review.comment, ""),
  images: safeImages(review).join(", "),
  isFeatured: Boolean(review.isFeatured)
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
      const response = await apiFetch<{ items: ProductOption[] }>("/api/products?page=1&limit=100&isActive=true");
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
        body: JSON.stringify(payloadFromForm(createForm, { requireProduct: true }))
      });
      setCreateForm(emptyForm);
      setShowCreate(false);
      setMessage("Review created successfully. Approve it to make it visible.");
      toast.success("Review created successfully.");
      await loadReviews();
    } catch (createError) {
      const message = createError instanceof Error ? createError.message : "Unable to create review";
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
        body: JSON.stringify(payloadFromForm(editForm, { requireProduct: false }))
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
        body: JSON.stringify({ status: nextStatus })
      });
      setMessage(`Review marked as ${nextStatus}.`);
      toast.success(`Review marked as ${nextStatus}.`);
      await loadReviews();
    } catch (statusError) {
      const message = statusError instanceof Error ? statusError.message : "Unable to update review status";
      setError(message);
      toast.error(message);
    } finally {
      setStatusUpdatingId("");
    }
  };

  const deleteReview = async (review: Review) => {
    const confirmed = window.confirm(`Delete review from ${safeText(review.customerName, "this customer")}?`);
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
      const message = deleteError instanceof Error ? deleteError.message : "Unable to delete review";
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
        <div className="mx-auto max-w-9xl space-y-6 px-4 py-6">
          {/* Header */}
          <section className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">Content</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Reviews & Testimonials</h1>
              <p className="mt-3 max-w-4xl text-sm leading-6 text-zinc-400 sm:text-base">
                Moderate customer reviews, approve genuine feedback, and feature the best testimonials.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button 
                type="button" 
                onClick={() => setShowCreate((v) => !v)} 
                className="h-11 rounded-xl border border-emerald-500 bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                {showCreate ? "Close Form" : "+ Create Review"}
              </button>
              <Link href="/dashboard" className="inline-flex h-11 items-center rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">
                Back to Dashboard
              </Link>
            </div>
          </section>

          {/* Summary Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Reviews" value={String(totalReviews)} />
            <SummaryCard label="Pending Moderation" value={String(pendingOnPage)} />
            <SummaryCard label="Approved" value={String(approvedOnPage)} />
            <SummaryCard label="Featured Testimonials" value={String(featuredOnPage)} />
          </section>

          {message && <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 p-4 text-sm font-medium text-emerald-400">{message}</div>}
          {error && <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div>}

          {/* Create Review Form */}
          {showCreate && (
            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-white sm:text-3xl">Add New Customer Review</h2>
                <p className="mt-3 text-sm leading-6 text-zinc-400 sm:text-base">Create a review that can be approved and featured as a testimonial.</p>
              </div>

              <form className="space-y-8" onSubmit={createReview}>
                <div className="grid gap-6 lg:grid-cols-4">
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-zinc-300">Reviewed Product</label>
                    <select 
                      value={createForm.product} 
                      onChange={(e) => updateCreateForm("product", e.target.value)} 
                      required
                      className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Select Product</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <Input label="Customer Name" value={createForm.customerName} onChange={(v) => updateCreateForm("customerName", v)} />
                  <Input label="Customer Email" type="email" value={createForm.customerEmail} onChange={(v) => updateCreateForm("customerEmail", v)} />
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-2">
                    <Input label="Rating (1-5)" value={createForm.rating} onChange={(v) => updateCreateForm("rating", v)} type="number" min="1" max="5" />
                  </div>
                  <div className="lg:col-span-10">
                    <Input label="Review Title" value={createForm.title} onChange={(v) => updateCreateForm("title", v)} placeholder="Excellent quality and fast delivery!" />
                  </div>
                </div>

                <Textarea label="Customer Comment" value={createForm.comment} onChange={(v) => updateCreateForm("comment", v)} />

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
                  <div className="flex gap-4">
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
            <div className="flex flex-col gap-3 border-b border-zinc-800 bg-zinc-900 p-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm text-zinc-400">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500"
                >
                  {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <span className="text-sm text-zinc-400">entries</span>
              </div>

              <div className="flex flex-col gap-3 lg:flex-row">
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500"
                >
                  <option value="">All Statuses</option>
                  {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>

                <form onSubmit={(e) => { e.preventDefault(); setAppliedSearch(search.trim()); setPage(1); }} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search reviews, customer or product..."
                    className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500 sm:w-80"
                  />
                  <button type="submit" className="h-11 rounded-xl border border-emerald-500 bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">Search</button>
                </form>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1060px] border-collapse text-sm">
                <thead className="bg-zinc-900">
                  <tr className="border-b border-zinc-700">
                    <th className="w-[35%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Review</th>
                    <th className="w-[22%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Product</th>
                    <th className="w-[9%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Rating</th>
                    <th className="w-[11%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Status</th>
                    <th className="w-[10%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Featured</th>
                    <th className="w-[13%] px-5 py-4 text-right font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">Loading reviews...</td>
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
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK MODE COMPONENTS ==================== */

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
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
  max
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

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-white">
      <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input 
          type="checkbox" 
          checked={checked} 
          onChange={(e) => onChange(e.target.checked)} 
          className="sr-only" 
        />
        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`} />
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
  onEditFormChange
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
          <form className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5" onSubmit={onSave}>
            <div className="grid gap-4 lg:grid-cols-4">
              <Input label="Customer Name" value={editForm.customerName} onChange={(v: string) => onEditFormChange("customerName", v)} />
              <Input label="Customer Email" value={editForm.customerEmail} onChange={(v: string) => onEditFormChange("customerEmail", v)} />
              <Input label="Rating" value={editForm.rating} onChange={(v: string) => onEditFormChange("rating", v)} type="number" min="1" max="5" />
              <Input label="Review Title" value={editForm.title} onChange={(v: string) => onEditFormChange("title", v)} />
            </div>
            <Textarea label="Customer Comment" value={editForm.comment} onChange={(v: string) => onEditFormChange("comment", v)} />
            <Input label="Image URLs (comma separated)" value={editForm.images} onChange={(v: string) => onEditFormChange("images", v)} />
            
            <div className="flex flex-wrap gap-4">
              <Checkbox label="Feature as testimonial" checked={editForm.isFeatured} onChange={(v: boolean) => onEditFormChange("isFeatured", v)} />
              <button type="submit" disabled={isSaving} className="rounded-xl border border-emerald-500 bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:border-zinc-700 disabled:bg-zinc-700 disabled:text-zinc-500">
                {isSaving ? "Saving..." : "Save Review"}
              </button>
              <button type="button" onClick={onCancelEdit} className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm text-zinc-300 transition hover:bg-zinc-800">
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
          <ImageThumb src={images[0] ?? ""} alt={title} fallback={reviewInitials(review)} size="large" />
          <div className="min-w-0">
            <p className="max-w-[300px] truncate font-semibold text-white" title={title}>{title}</p>
            <p className="mt-1 max-w-[300px] truncate text-sm font-medium text-zinc-300" title={`${customerName} / ${customerEmail}`}>{customerName} / {customerEmail}</p>
            <p className="mt-2 line-clamp-2 max-w-[340px] text-sm leading-6 text-zinc-400">{comment}</p>
          </div>
        </div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 align-top">
        <div className="flex items-center gap-3">
          <ImageThumb src={productImage(review.product)} alt={productName(review.product)} fallback={productInitials(review.product)} size="small" />
          <div className="min-w-0">
            <p className="max-w-[190px] truncate font-medium text-white" title={productName(review.product)}>{productName(review.product)}</p>
            <p className="mt-1 text-xs text-zinc-500">{formatDate(review.createdAt)}</p>
          </div>
        </div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <div className="font-admin-mono font-semibold text-white">{rating}/5</div>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <span className={`inline-flex rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusStyles[review.status as ReviewStatus]}`}>
          {review.status.toUpperCase()}
        </span>
      </td>
      <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
        <span className={`inline-flex rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${review.isFeatured ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>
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
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <button onClick={() => onBeginEdit(review)} className="flex-1 rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">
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

function ImageThumb({ src, alt, fallback, size }: { src: string; alt: string; fallback: string; size: "small" | "large" }) {
  const [hasError, setHasError] = useState(false);
  const sizeClass = size === "large" ? "h-16 w-16" : "h-12 w-12";

  return (
    <div className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-sm font-bold text-zinc-500`}>
      {src && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} onError={() => setHasError(true)} className="h-full w-full object-cover" />
      ) : (
        fallback
      )}
    </div>
  );
}
