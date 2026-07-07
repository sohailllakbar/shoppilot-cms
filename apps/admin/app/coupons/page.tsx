// "use client";

// import { useEffect, useMemo, useState } from "react";
// import type { FormEvent } from "react";
// import Link from "next/link";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import type { Coupon, CouponDetailResponse, CouponDiscountType, CouponListResponse, CouponValidationResponse } from "./types";

// const discountTypes: CouponDiscountType[] = ["percentage", "fixed"];

// const emptyForm = {
//   code: "",
//   title: "",
//   description: "",
//   discountType: "percentage" as CouponDiscountType,
//   discountValue: "10",
//   minimumOrderAmount: "0",
//   maximumDiscountAmount: "",
//   usageLimit: "",
//   startDate: "",
//   endDate: "",
//   isActive: true
// };

// type CouponForm = typeof emptyForm;

// const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
// const formatLabel = (value: string) => value.replaceAll("_", " ");
// const toDateInput = (value: string | null) => {
//   if (!value) return "";
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
// };
// const formatDate = (value: string | null) => {
//   if (!value) return "No limit";
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? "Invalid date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
// };
// const couponStatus = (coupon: Coupon) => {
//   const now = Date.now();
//   if (!coupon.isActive) return "inactive";
//   const startTime = coupon.startDate ? new Date(coupon.startDate).getTime() : null;
//   const endTime = coupon.endDate ? new Date(coupon.endDate).getTime() : null;
//   if (startTime && !Number.isNaN(startTime) && startTime > now) return "scheduled";
//   if (endTime && !Number.isNaN(endTime) && endTime < now) return "expired";
//   if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return "used up";
//   return "active";
// };
// const statusStyle = (status: string) => {
//   if (status === "active") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
//   if (status === "scheduled") return "bg-sky-50 text-sky-700 ring-sky-200";
//   if (status === "expired" || status === "used up") return "bg-red-50 text-red-700 ring-red-200";
//   return "bg-slate-100 text-slate-700 ring-slate-200";
// };

// const formFromCoupon = (coupon: Coupon): CouponForm => ({
//   code: coupon.code,
//   title: coupon.title,
//   description: coupon.description,
//   discountType: coupon.discountType,
//   discountValue: String(coupon.discountValue),
//   minimumOrderAmount: String(coupon.minimumOrderAmount),
//   maximumDiscountAmount: coupon.maximumDiscountAmount === null ? "" : String(coupon.maximumDiscountAmount),
//   usageLimit: coupon.usageLimit === null ? "" : String(coupon.usageLimit),
//   startDate: toDateInput(coupon.startDate),
//   endDate: toDateInput(coupon.endDate),
//   isActive: coupon.isActive
// });

// const readNumber = (value: string, label: string, { allowZero = true, integer = false } = {}) => {
//   const number = Number(value);
//   if (!Number.isFinite(number) || number < 0 || (!allowZero && number <= 0) || (integer && !Number.isInteger(number))) {
//     throw new Error(`${label} must be ${allowZero ? "zero or more" : "greater than zero"}.`);
//   }
//   return number;
// };

// const payloadFromForm = (form: CouponForm) => {
//   const code = form.code.trim().toUpperCase();
//   const title = form.title.trim();
//   if (!code) throw new Error("Coupon code is required.");
//   if (!title) throw new Error("Coupon title is required.");

//   const discountValue = readNumber(form.discountValue, "Discount value", { allowZero: false });
//   if (form.discountType === "percentage" && discountValue > 100) {
//     throw new Error("Percentage discount cannot be greater than 100.");
//   }

//   const startDate = form.startDate || null;
//   const endDate = form.endDate || null;
//   if (startDate && endDate && new Date(startDate).getTime() > new Date(endDate).getTime()) {
//     throw new Error("End date must be after start date.");
//   }

//   return {
//     code,
//     title,
//     description: form.description.trim(),
//     discountType: form.discountType,
//     discountValue,
//     minimumOrderAmount: readNumber(form.minimumOrderAmount, "Minimum order"),
//     maximumDiscountAmount: form.maximumDiscountAmount ? readNumber(form.maximumDiscountAmount, "Maximum discount", { allowZero: false }) : null,
//     usageLimit: form.usageLimit ? readNumber(form.usageLimit, "Usage limit", { allowZero: false, integer: true }) : null,
//     startDate,
//     endDate,
//     isActive: form.isActive
//   };
// };

// export default function CouponsPage() {
//   const [coupons, setCoupons] = useState<Coupon[]>([]);
//   const [search, setSearch] = useState("");
//   const [isActive, setIsActive] = useState("");
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalCoupons, setTotalCoupons] = useState(0);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isCreating, setIsCreating] = useState(false);
//   const [isSaving, setIsSaving] = useState(false);
//   const [deletingId, setDeletingId] = useState("");
//   const [editingId, setEditingId] = useState("");
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [form, setForm] = useState<CouponForm>(emptyForm);
//   const [editForm, setEditForm] = useState<CouponForm>(emptyForm);
//   const [validateCode, setValidateCode] = useState("");
//   const [validateAmount, setValidateAmount] = useState("1000");
//   const [validationResult, setValidationResult] = useState<CouponValidationResponse | null>(null);
//   const [isValidating, setIsValidating] = useState(false);

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: "10" });
//     if (search.trim()) params.set("search", search.trim());
//     if (isActive) params.set("isActive", isActive);
//     return params.toString();
//   }, [page, search, isActive]);

//   const loadCoupons = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<CouponListResponse>(`/api/coupons?${query}`);
//       setCoupons(response.data?.coupons ?? []);
//       setTotalPages(response.data?.pagination.totalPages || 1);
//       setTotalCoupons(response.data?.pagination.total ?? 0);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load coupons");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadCoupons();
//   }, [query]);

//   const updateForm = (field: keyof CouponForm, value: string | boolean) => {
//     setForm((current) => ({ ...current, [field]: field === "code" && typeof value === "string" ? value.toUpperCase() : value }));
//   };

//   const updateEditForm = (field: keyof CouponForm, value: string | boolean) => {
//     setEditForm((current) => ({ ...current, [field]: field === "code" && typeof value === "string" ? value.toUpperCase() : value }));
//   };

//   const createCoupon = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsCreating(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<CouponDetailResponse>("/api/coupons", {
//         method: "POST",
//         body: JSON.stringify(payloadFromForm(form))
//       });
//       setForm(emptyForm);
//       setMessage("Coupon created successfully.");
//       await loadCoupons();
//     } catch (createError) {
//       setError(createError instanceof Error ? createError.message : "Unable to create coupon");
//     } finally {
//       setIsCreating(false);
//     }
//   };

//   const beginEdit = (coupon: Coupon) => {
//     setEditingId(coupon._id);
//     setMessage("");
//     setError("");
//     setEditForm(formFromCoupon(coupon));
//   };

//   const saveCoupon = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     if (!editingId) return;

//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch<CouponDetailResponse>(`/api/coupons/${editingId}`, {
//         method: "PATCH",
//         body: JSON.stringify(payloadFromForm(editForm))
//       });
//       setEditingId("");
//       setMessage("Coupon updated successfully.");
//       await loadCoupons();
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to update coupon");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const deleteCoupon = async (coupon: Coupon) => {
//     const confirmed = window.confirm(`Delete coupon "${coupon.code}"?`);
//     if (!confirmed) return;

//     setDeletingId(coupon._id);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch(`/api/coupons/${coupon._id}`, { method: "DELETE" });
//       setMessage("Coupon deleted successfully.");
//       if (coupons.length === 1 && page > 1) {
//         setPage((value) => Math.max(1, value - 1));
//       } else {
//         await loadCoupons();
//       }
//     } catch (deleteError) {
//       setError(deleteError instanceof Error ? deleteError.message : "Unable to delete coupon");
//     } finally {
//       setDeletingId("");
//     }
//   };

//   const validateCoupon = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsValidating(true);
//     setValidationResult(null);
//     setMessage("");
//     setError("");
//     try {
//       const code = validateCode.trim().toUpperCase();
//       if (!code) throw new Error("Coupon code is required.");
//       const orderAmount = readNumber(validateAmount, "Order amount", { allowZero: false });

//       const response = await apiFetch<CouponValidationResponse>("/api/coupons/validate", {
//         method: "POST",
//         body: JSON.stringify({
//           code,
//           orderAmount
//         })
//       });
//       setValidationResult(response.data ?? null);
//       setMessage("Coupon validation completed.");
//     } catch (validationError) {
//       setError(validationError instanceof Error ? validationError.message : "Unable to validate coupon");
//     } finally {
//       setIsValidating(false);
//     }
//   };

//   const activeOnPage = coupons.filter((coupon) => couponStatus(coupon) === "active").length;
//   const usedOnPage = coupons.reduce((sum, coupon) => sum + coupon.usedCount, 0);
//   const limitedOnPage = coupons.filter((coupon) => coupon.usageLimit !== null).length;

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <p className="text-sm font-semibold uppercase text-slate-500">Coupons</p>
//               <h1 className="mt-1 text-2xl font-semibold text-slate-950">Coupon Management</h1>
//               <p className="mt-1 text-sm text-slate-500">Create and manage discount codes for checkout campaigns.</p>
//             </div>
//             <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
//               Back to dashboard
//             </Link>
//           </section>

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <SummaryCard label="Total coupons" value={String(totalCoupons)} />
//             <SummaryCard label="Active visible" value={String(activeOnPage)} />
//             <SummaryCard label="Visible usage" value={String(usedOnPage)} />
//             <SummaryCard label="Limited visible" value={String(limitedOnPage)} />
//           </section>

//           <section className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
//             <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <div>
//                 <h2 className="text-lg font-semibold text-slate-950">Create coupon</h2>
//                 <p className="mt-1 text-sm text-slate-500">Set discount rules, usage limits, and campaign dates.</p>
//               </div>
//               <form className="mt-5 space-y-4" onSubmit={createCoupon}>
//                 <CouponFields form={form} onChange={updateForm} />
//                 <div className="flex flex-wrap items-center gap-3">
//                   <Checkbox label="Active" checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
//                   <button type="submit" disabled={isCreating || isSaving} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                     {isCreating ? "Creating..." : "Create coupon"}
//                   </button>
//                 </div>
//               </form>
//             </section>

//             <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <div>
//                 <h2 className="text-lg font-semibold text-slate-950">Validate coupon</h2>
//                 <p className="mt-1 text-sm text-slate-500">Check customer-facing discount behavior against an order amount.</p>
//               </div>
//               <form className="mt-5 space-y-4" onSubmit={validateCoupon}>
//                 <Input label="Coupon code" value={validateCode} onChange={(value) => setValidateCode(value.toUpperCase())} />
//                 <Input label="Order amount" value={validateAmount} onChange={setValidateAmount} type="number" />
//                 <button type="submit" disabled={isValidating} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                   {isValidating ? "Validating..." : "Validate coupon"}
//                 </button>
//               </form>
//               {validationResult ? (
//                 <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
//                   <p className="font-bold">{validationResult.code}</p>
//                   <p className="mt-1">Discount: {formatMoney(validationResult.discountAmount)}</p>
//                   <p className="mt-1">Final amount: {formatMoney(validationResult.finalAmount)}</p>
//                 </div>
//               ) : null}
//             </section>
//           </section>

//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

//           <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
//             <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_170px]">
//               <input
//                 value={search}
//                 onChange={(event) => {
//                   setSearch(event.target.value);
//                   setPage(1);
//                 }}
//                 placeholder="Search code, title, description"
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               />
//               <select
//                 value={isActive}
//                 onChange={(event) => {
//                   setIsActive(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All statuses</option>
//                 <option value="true">Active</option>
//                 <option value="false">Inactive</option>
//               </select>
//             </div>

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-left text-sm">
//                 <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Coupon</th>
//                     <th className="px-4 py-3 font-semibold">Discount</th>
//                     <th className="px-4 py-3 font-semibold">Rules</th>
//                     <th className="px-4 py-3 font-semibold">Usage</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                     <th className="px-4 py-3 font-semibold">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         Loading coupons...
//                       </td>
//                     </tr>
//                   ) : coupons.length ? (
//                     coupons.map((coupon) => {
//                       const status = couponStatus(coupon);
//                       return (
//                         <tr key={coupon._id} className="align-top hover:bg-slate-50">
//                           {editingId === coupon._id ? (
//                             <td className="px-4 py-4" colSpan={6}>
//                               <form className="space-y-4" onSubmit={saveCoupon}>
//                                 <CouponFields form={editForm} onChange={updateEditForm} />
//                                 <div className="flex flex-wrap items-center gap-3">
//                                   <Checkbox label="Active" checked={editForm.isActive} onChange={(value) => updateEditForm("isActive", value)} />
//                                   <button type="submit" disabled={isSaving || isCreating} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                                     {isSaving ? "Saving..." : "Save coupon"}
//                                   </button>
//                                   <button type="button" disabled={isSaving} onClick={() => setEditingId("")} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
//                                     Cancel
//                                   </button>
//                                 </div>
//                               </form>
//                             </td>
//                           ) : (
//                             <>
//                               <td className="px-4 py-4">
//                                 <p className="font-semibold text-slate-950">{coupon.code}</p>
//                                 <p className="mt-1 text-slate-700">{coupon.title}</p>
//                                 <p className="mt-1 max-w-xs text-slate-500">{coupon.description || "No description"}</p>
//                               </td>
//                               <td className="px-4 py-4">
//                                 <p className="font-semibold capitalize text-slate-950">
//                                   {coupon.discountType === "percentage" ? `${coupon.discountValue}%` : formatMoney(coupon.discountValue)}
//                                 </p>
//                                 <p className="mt-1 text-slate-500">{formatLabel(coupon.discountType)}</p>
//                               </td>
//                               <td className="px-4 py-4">
//                                 <p className="text-slate-700">Min {formatMoney(coupon.minimumOrderAmount)}</p>
//                                 <p className="mt-1 text-slate-500">Max {coupon.maximumDiscountAmount === null ? "No cap" : formatMoney(coupon.maximumDiscountAmount)}</p>
//                                 <p className="mt-1 text-slate-500">
//                                   {formatDate(coupon.startDate)} to {formatDate(coupon.endDate)}
//                                 </p>
//                               </td>
//                               <td className="px-4 py-4 font-medium text-slate-700">
//                                 {coupon.usedCount} / {coupon.usageLimit ?? "Unlimited"}
//                               </td>
//                               <td className="px-4 py-4">
//                                 <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${statusStyle(status)}`}>{status}</span>
//                               </td>
//                               <td className="px-4 py-4">
//                                 <div className="flex flex-wrap gap-2">
//                                   <button type="button" onClick={() => beginEdit(coupon)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                                     Edit
//                                   </button>
//                                   <button
//                                     type="button"
//                                     disabled={deletingId === coupon._id}
//                                     onClick={() => void deleteCoupon(coupon)}
//                                     className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
//                                   >
//                                     {deletingId === coupon._id ? "Deleting..." : "Delete"}
//                                   </button>
//                                 </div>
//                               </td>
//                             </>
//                           )}
//                         </tr>
//                       );
//                     })
//                   ) : (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         No coupons found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
//               <p className="text-sm text-slate-500">
//                 Page {page} of {totalPages}
//               </p>
//               <div className="flex gap-2">
//                 <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
//                   Previous
//                 </button>
//                 <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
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

// function CouponFields({ form, onChange }: { form: CouponForm; onChange: (field: keyof CouponForm, value: string | boolean) => void }) {
//   return (
//     <>
//       <div className="grid gap-3 lg:grid-cols-4">
//         <Input label="Code" value={form.code} onChange={(value) => onChange("code", value)} />
//         <Input label="Title" value={form.title} onChange={(value) => onChange("title", value)} />
//         <label className="block">
//           <span className="mb-2 block text-sm font-semibold text-slate-700">Discount type</span>
//           <select
//             value={form.discountType}
//             onChange={(event) => onChange("discountType", event.target.value as CouponDiscountType)}
//             className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//           >
//             {discountTypes.map((type) => (
//               <option key={type} value={type}>
//                 {formatLabel(type)}
//               </option>
//             ))}
//           </select>
//         </label>
//         <Input label="Discount value" value={form.discountValue} onChange={(value) => onChange("discountValue", value)} type="number" />
//       </div>
//       <Textarea label="Description" value={form.description} onChange={(value) => onChange("description", value)} />
//       <div className="grid gap-3 lg:grid-cols-4">
//         <Input label="Minimum order" value={form.minimumOrderAmount} onChange={(value) => onChange("minimumOrderAmount", value)} type="number" />
//         <Input label="Maximum discount" value={form.maximumDiscountAmount} onChange={(value) => onChange("maximumDiscountAmount", value)} type="number" />
//         <Input label="Usage limit" value={form.usageLimit} onChange={(value) => onChange("usageLimit", value)} type="number" />
//         <Input label="Start date" value={form.startDate} onChange={(value) => onChange("startDate", value)} type="date" />
//         <Input label="End date" value={form.endDate} onChange={(value) => onChange("endDate", value)} type="date" />
//       </div>
//     </>
//   );
// }

// function SummaryCard({ label, value }: { label: string; value: string }) {
//   return (
//     <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
//     </article>
//   );
// }

// function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <input
//         type={type}
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }

// function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <textarea
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         rows={3}
//         className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }

// function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
//   return (
//     <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//       <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//       {label}
//     </label>
//   );
// }



// -- above original - // 




"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Coupon, CouponDetailResponse, CouponDiscountType, CouponListResponse, CouponValidationResponse } from "./types";

const discountTypes: CouponDiscountType[] = ["percentage", "fixed"];

const emptyForm = {
  code: "",
  title: "",
  description: "",
  discountType: "percentage" as CouponDiscountType,
  discountValue: "10",
  minimumOrderAmount: "0",
  maximumDiscountAmount: "",
  usageLimit: "",
  startDate: "",
  endDate: "",
  isActive: true
};

type CouponForm = typeof emptyForm;

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ").toUpperCase();
const toDateInput = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};
const formatDate = (value: string | null) => {
  if (!value) return "No limit";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Invalid date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const couponStatus = (coupon: Coupon) => {
  const now = Date.now();
  if (!coupon.isActive) return "inactive";
  const startTime = coupon.startDate ? new Date(coupon.startDate).getTime() : null;
  const endTime = coupon.endDate ? new Date(coupon.endDate).getTime() : null;
  if (startTime && startTime > now) return "scheduled";
  if (endTime && endTime < now) return "expired";
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return "used up";
  return "active";
};

const statusStyle = (status: string) => {
  if (status === "active") return "border-emerald-500/50 bg-emerald-500/10 text-emerald-400";
  if (status === "scheduled") return "border-sky-500/50 bg-sky-500/10 text-sky-400";
  if (status === "expired" || status === "used up" || status === "inactive") 
    return "border-red-500/50 bg-red-500/10 text-red-400";
  return "border-zinc-700 bg-zinc-800 text-zinc-400";
};

const formFromCoupon = (coupon: Coupon): CouponForm => ({
  code: coupon.code,
  title: coupon.title,
  description: coupon.description,
  discountType: coupon.discountType,
  discountValue: String(coupon.discountValue),
  minimumOrderAmount: String(coupon.minimumOrderAmount),
  maximumDiscountAmount: coupon.maximumDiscountAmount === null ? "" : String(coupon.maximumDiscountAmount),
  usageLimit: coupon.usageLimit === null ? "" : String(coupon.usageLimit),
  startDate: toDateInput(coupon.startDate),
  endDate: toDateInput(coupon.endDate),
  isActive: coupon.isActive
});

const readNumber = (value: string, label: string, { allowZero = true, integer = false } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || (!allowZero && number <= 0) || (integer && !Number.isInteger(number))) {
    throw new Error(`${label} must be ${allowZero ? "zero or more" : "greater than zero"}.`);
  }
  return number;
};

const payloadFromForm = (form: CouponForm) => {
  const code = form.code.trim().toUpperCase();
  const title = form.title.trim();
  if (!code) throw new Error("Coupon code is required.");
  if (!title) throw new Error("Coupon title is required.");

  const discountValue = readNumber(form.discountValue, "Discount value", { allowZero: false });
  if (form.discountType === "percentage" && discountValue > 100) {
    throw new Error("Percentage discount cannot be greater than 100.");
  }

  const startDate = form.startDate || null;
  const endDate = form.endDate || null;
  if (startDate && endDate && new Date(startDate).getTime() > new Date(endDate).getTime()) {
    throw new Error("End date must be after start date.");
  }

  return {
    code,
    title,
    description: form.description.trim(),
    discountType: form.discountType,
    discountValue,
    minimumOrderAmount: readNumber(form.minimumOrderAmount, "Minimum order"),
    maximumDiscountAmount: form.maximumDiscountAmount ? readNumber(form.maximumDiscountAmount, "Maximum discount", { allowZero: false }) : null,
    usageLimit: form.usageLimit ? readNumber(form.usageLimit, "Usage limit", { allowZero: false, integer: true }) : null,
    startDate,
    endDate,
    isActive: form.isActive
  };
};

export default function CouponsPage() {
  const toast = useAdminToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCoupons, setTotalCoupons] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState<CouponForm>(emptyForm);
  const [editForm, setEditForm] = useState<CouponForm>(emptyForm);
  const [validateCode, setValidateCode] = useState("");
  const [validateAmount, setValidateAmount] = useState("1000");
  const [validationResult, setValidationResult] = useState<CouponValidationResponse | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (isActive) params.set("isActive", isActive);
    return params.toString();
  }, [page, search, isActive]);

  const loadCoupons = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<CouponListResponse>(`/api/coupons?${query}`);
      setCoupons(response.data?.coupons ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalCoupons(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load coupons";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCoupons();
  }, [query]);

  const updateForm = (field: keyof CouponForm, value: string | boolean) => {
    setForm((current) => ({ 
      ...current, 
      [field]: field === "code" && typeof value === "string" ? value.toUpperCase() : value 
    }));
  };

  const updateEditForm = (field: keyof CouponForm, value: string | boolean) => {
    setEditForm((current) => ({ 
      ...current, 
      [field]: field === "code" && typeof value === "string" ? value.toUpperCase() : value 
    }));
  };

  const createCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<CouponDetailResponse>("/api/coupons", {
        method: "POST",
        body: JSON.stringify(payloadFromForm(form))
      });
      setForm(emptyForm);
      setMessage("Coupon created successfully.");
      toast.success("Coupon created successfully.");
      await loadCoupons();
    } catch (createError) {
      const message = createError instanceof Error ? createError.message : "Unable to create coupon";
      setError(message);
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  const beginEdit = (coupon: Coupon) => {
    setEditingId(coupon._id);
    setMessage("");
    setError("");
    setEditForm(formFromCoupon(coupon));
  };

  const saveCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<CouponDetailResponse>(`/api/coupons/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payloadFromForm(editForm))
      });
      setEditingId("");
      setMessage("Coupon updated successfully.");
      toast.success("Coupon updated successfully.");
      await loadCoupons();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Unable to update coupon";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteCoupon = async (coupon: Coupon) => {
    const confirmed = window.confirm(`Delete coupon "${coupon.code}"?`);
    if (!confirmed) return;

    setDeletingId(coupon._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/coupons/${coupon._id}`, { method: "DELETE" });
      setMessage("Coupon deleted successfully.");
      toast.success("Coupon deleted successfully.");
      if (coupons.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadCoupons();
      }
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : "Unable to delete coupon";
      setError(message);
      toast.error(message);
    } finally {
      setDeletingId("");
    }
  };

  const validateCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsValidating(true);
    setValidationResult(null);
    setMessage("");
    setError("");
    try {
      const code = validateCode.trim().toUpperCase();
      if (!code) throw new Error("Coupon code is required.");
      const orderAmount = readNumber(validateAmount, "Order amount", { allowZero: false });

      const response = await apiFetch<CouponValidationResponse>("/api/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, orderAmount })
      });
      setValidationResult(response.data ?? null);
      setMessage("Coupon validation completed.");
      toast.success("Coupon validation completed.");
    } catch (validationError) {
      const message = validationError instanceof Error ? validationError.message : "Unable to validate coupon";
      setError(message);
      toast.error(message);
    } finally {
      setIsValidating(false);
    }
  };

  const activeOnPage = coupons.filter((coupon) => couponStatus(coupon) === "active").length;
  const usedOnPage = coupons.reduce((sum, coupon) => sum + coupon.usedCount, 0);
  const limitedOnPage = coupons.filter((coupon) => coupon.usageLimit !== null).length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-9xl space-y-6 px-4 py-6">
          {/* Header */}
          <section className="flex flex-col gap-4 border border-zinc-800 bg-zinc-950 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">Promotions</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Coupon Management</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">
                Create and manage discount codes for marketing campaigns and customer retention.
              </p>
            </div>
            <Link 
              href="/dashboard" 
              className="inline-flex h-11 items-center border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Coupons" value={String(totalCoupons)} />
            <SummaryCard label="Active on Page" value={String(activeOnPage)} />
            <SummaryCard label="Total Usage" value={String(usedOnPage)} />
            <SummaryCard label="Limited Usage" value={String(limitedOnPage)} />
          </section>
 
           {/* Create + Validate Section */}
          

          {message && <div className="border border-emerald-900/50 bg-emerald-950/50 p-4 text-sm font-medium text-emerald-400">{message}</div>}
          {error && <div className="border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div>}

          {/* Coupons Table */}
          <section className="overflow-hidden border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Table Header */}
            <div className="flex flex-col border-b border-zinc-800 bg-zinc-900 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white sm:text-3xl">All Coupons</h2>
                <p className="mt-1 text-sm text-zinc-400 sm:text-base">Manage promotional codes and campaign performance</p>
              </div>
            </div>

            {/* Filters */}
            <div className="grid gap-3 border-b border-zinc-800 p-5 md:grid-cols-[1fr_190px]">
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search code, title or description..."
                className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <select
                value={isActive}
                onChange={(e) => { setIsActive(e.target.value); setPage(1); }}
                className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[920px] border-collapse text-sm">
                <thead className="bg-zinc-900">
                  <tr className="border-b border-zinc-700">
                    <th className="w-[27%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Coupon</th>
                    <th className="w-[15%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Discount</th>
                    <th className="w-[22%] border-r border-zinc-700 px-5 py-4 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Rules</th>
                    <th className="w-[12%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Usage</th>
                    <th className="w-[12%] border-r border-zinc-700 px-5 py-4 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Status</th>
                    <th className="w-[12%] px-5 py-4 text-right font-admin-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">Loading coupons...</td>
                    </tr>
                  ) : coupons.length > 0 ? (
                    coupons.map((coupon) => {
                      const status = couponStatus(coupon);
                      return (
                        <tr key={coupon._id} className="hover:bg-zinc-900/70 transition-all duration-200 group">
                          {editingId === coupon._id ? (
                            <td colSpan={6} className="border-b border-zinc-700 bg-zinc-900/50 px-5 py-6">
                              <form className="space-y-8" onSubmit={saveCoupon}>
                                <CouponFields form={editForm} onChange={updateEditForm} />
                                <div className="flex flex-wrap gap-4">
                                  <Checkbox 
                                    label="Active" 
                                    checked={editForm.isActive} 
                                    onChange={(value) => updateEditForm("isActive", value)} 
                                  />
                                  <button 
                                    type="submit" 
                                    disabled={isSaving} 
                                    className="border border-emerald-500 bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                                  >
                                    {isSaving ? "Saving..." : "Save Changes"}
                                  </button>
                                  <button 
                                    type="button" 
                                    onClick={() => setEditingId("")} 
                                    className="border border-zinc-700 px-6 py-3 text-sm text-zinc-300 transition hover:bg-zinc-800"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            </td>
                          ) : (
                            <>
                              <td className="border-r border-zinc-800 px-5 py-5 align-top">
                                <p className="font-admin-mono text-base font-semibold tracking-wide text-white">{coupon.code}</p>
                                <p className="mt-1 max-w-[260px] truncate font-medium text-zinc-200" title={coupon.title}>{coupon.title}</p>
                                <p className="mt-2 max-w-[280px] truncate text-xs text-zinc-500" title={coupon.description || "No description"}>{coupon.description || "No description"}</p>
                              </td>
                              <td className="border-r border-zinc-800 px-5 py-5 align-top">
                                <p className="font-admin-mono text-base font-semibold text-white">
                                  {coupon.discountType === "percentage" 
                                    ? `${coupon.discountValue}%` 
                                    : formatMoney(coupon.discountValue)}
                                </p>
                                <p className="mt-1 text-xs capitalize text-zinc-500">{formatLabel(coupon.discountType)}</p>
                              </td>
                              <td className="border-r border-zinc-800 px-5 py-5 align-top text-sm">
                                <p className="font-medium text-zinc-200">Min order <span className="font-admin-mono text-emerald-400">{formatMoney(coupon.minimumOrderAmount)}</span></p>
                                <p className="mt-1 text-zinc-400">Cap <span className="font-admin-mono text-zinc-200">{coupon.maximumDiscountAmount ? formatMoney(coupon.maximumDiscountAmount) : "No cap"}</span></p>
                                <p className="mt-2 max-w-[220px] truncate text-xs text-zinc-500" title={`${formatDate(coupon.startDate)} to ${formatDate(coupon.endDate)}`}>
                                  {formatDate(coupon.startDate)} to {formatDate(coupon.endDate)}
                                </p>
                              </td>
                              <td className="border-r border-zinc-800 px-5 py-5 text-center align-top font-admin-mono font-semibold text-white">
                                {coupon.usedCount} / {coupon.usageLimit ?? "Unlimited"}
                              </td>
                              <td className="border-r border-zinc-800 px-5 py-5 text-center align-top">
                                <span className={`inline-flex border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusStyle(status)}`}>
                                  {status.toUpperCase()}
                                </span>
                              </td>
                              <td className="px-5 py-5 text-right align-top">
                                <div className="flex justify-end gap-2">
                                  <button 
                                    onClick={() => beginEdit(coupon)} 
                                    className="border border-zinc-600 bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    disabled={deletingId === coupon._id}
                                    onClick={() => void deleteCoupon(coupon)}
                                    className="border border-red-900/70 px-4 py-2.5 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:opacity-50"
                                  >
                                    {deletingId === coupon._id ? "Deleting..." : "Delete"}
                                  </button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-8 py-24 text-center text-zinc-400">No coupons found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} / Showing {coupons.length} of {totalCoupons} coupons
              </p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>


          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                       {/* ==================== CREATE NEW COUPON ==================== */}
            <section className="rounded-md border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
              <div className="mb-8">
                <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Create New Coupon</h2>
                <p className="mt-3 text-sm leading-6 text-zinc-400 sm:text-base">
                  Define discount rules, usage limits, and campaign validity period.
                </p>
              </div>

              <form className="space-y-8" onSubmit={createCoupon}>
                {/* Basic Information */}
                <div>
                  <p className="mb-4 font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Basic Information</p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input label="Coupon Code" value={form.code} onChange={(value) => updateForm("code", value)} />
                    <Input label="Coupon Title" value={form.title} onChange={(value) => updateForm("title", value)} />
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-zinc-300">Discount Type</label>
                      <select
                        value={form.discountType}
                        onChange={(e) => updateForm("discountType", e.target.value as CouponDiscountType)}
                        className="h-11 w-full border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      >
                        {discountTypes.map((type) => (
                          <option key={type} value={type}>{formatLabel(type)}</option>
                        ))}
                      </select>
                    </div>
                    <Input 
                      label="Discount Value" 
                      value={form.discountValue} 
                      onChange={(value) => updateForm("discountValue", value)} 
                      type="number" 
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <p className="mb-4 font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Description</p>
                  <Textarea 
                    label="Description (optional)" 
                    value={form.description} 
                    onChange={(value) => updateForm("description", value)} 
                  />
                </div>

                {/* Rules & Limits */}
                <div>
                  <p className="mb-4 font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Rules & Limits</p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input 
                      label="Minimum Order Amount" 
                      value={form.minimumOrderAmount} 
                      onChange={(value) => updateForm("minimumOrderAmount", value)} 
                      type="number" 
                    />
                    <Input 
                      label="Maximum Discount Cap" 
                      value={form.maximumDiscountAmount} 
                      onChange={(value) => updateForm("maximumDiscountAmount", value)} 
                      type="number" 
                    />
                    <Input 
                      label="Usage Limit" 
                      value={form.usageLimit} 
                      onChange={(value) => updateForm("usageLimit", value)} 
                      type="number" 
                    />
                    <Input 
                      label="Start Date" 
                      value={form.startDate} 
                      onChange={(value) => updateForm("startDate", value)} 
                      type="date" 
                    />
                    <Input 
                      label="End Date" 
                      value={form.endDate} 
                      onChange={(value) => updateForm("endDate", value)} 
                      type="date" 
                    />
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-col justify-between gap-4 border-t border-zinc-800 pt-6 sm:flex-row sm:items-center">
                  <Checkbox 
                    label="Activate this coupon immediately" 
                    checked={form.isActive} 
                    onChange={(value) => updateForm("isActive", value)} 
                  />
                  
                  <button 
                    type="submit" 
                    disabled={isCreating} 
                    className="h-11 min-w-[180px] border border-emerald-500 bg-emerald-600 px-6 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:border-zinc-700 disabled:bg-zinc-700"
                  >
                    {isCreating ? "Creating Coupon..." : "Create Coupon"}
                  </button>
                </div>
              </form>
            </section>

            {/* Validate Coupon */}
            <section className="rounded-md border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-white">Validate Coupon</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">Test how a coupon behaves for a specific order amount.</p>
              </div>
              <form className="space-y-6" onSubmit={validateCoupon}>
                <Input 
                  label="Coupon Code" 
                  value={validateCode} 
                  onChange={(value) => setValidateCode(value.toUpperCase())} 
                />
                <Input 
                  label="Order Amount (PKR)" 
                  value={validateAmount} 
                  onChange={setValidateAmount} 
                  type="number" 
                />
                <button 
                  type="submit" 
                  disabled={isValidating} 
                  className="h-11 w-full border border-emerald-500 bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:border-zinc-700 disabled:bg-zinc-700"
                >
                  {isValidating ? "Validating..." : "Validate Coupon"}
                </button>
              </form>

              {validationResult && (
                <div className="mt-6 border border-emerald-900/50 bg-emerald-950/50 p-5">
                  <p className="font-semibold text-emerald-400">{validationResult.code}</p>
                  <div className="mt-4 space-y-2 text-sm">
                    <p>Discount Applied: <span className="font-medium text-white">{formatMoney(validationResult.discountAmount)}</span></p>
                    <p>Final Amount: <span className="font-medium text-white">{formatMoney(validationResult.finalAmount)}</span></p>
                  </div>
                </div>
              )}
            </section>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== REUSABLE COMPONENTS ==================== */

function CouponFields({ form, onChange }: { form: CouponForm; onChange: (field: keyof CouponForm, value: string | boolean) => void }) {
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-4">
        <Input label="Coupon Code" value={form.code} onChange={(value) => onChange("code", value)} />
        <Input label="Title" value={form.title} onChange={(value) => onChange("title", value)} />
        <div>
          <label className="mb-2 block text-sm font-semibold text-zinc-300">Discount Type</label>
          <select
            value={form.discountType}
            onChange={(e) => onChange("discountType", e.target.value as CouponDiscountType)}
            className="h-11 w-full border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            {discountTypes.map((type) => (
              <option key={type} value={type}>{formatLabel(type)}</option>
            ))}
          </select>
        </div>
        <Input label="Discount Value" value={form.discountValue} onChange={(value) => onChange("discountValue", value)} type="number" />
      </div>

      <Textarea label="Description" value={form.description} onChange={(value) => onChange("description", value)} />

      <div className="grid gap-4 lg:grid-cols-5">
        <Input label="Min Order Amount" value={form.minimumOrderAmount} onChange={(value) => onChange("minimumOrderAmount", value)} type="number" />
        <Input label="Max Discount" value={form.maximumDiscountAmount} onChange={(value) => onChange("maximumDiscountAmount", value)} type="number" />
        <Input label="Usage Limit" value={form.usageLimit} onChange={(value) => onChange("usageLimit", value)} type="number" />
        <Input label="Start Date" value={form.startDate} onChange={(value) => onChange("startDate", value)} type="date" />
        <Input label="End Date" value={form.endDate} onChange={(value) => onChange("endDate", value)} type="date" />
      </div>
    </>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { 
  label: string; 
  value: string; 
  onChange: (value: string) => void; 
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Textarea({ label, value, onChange }: { 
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
        className="min-h-28 w-full resize-y border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { 
  label: string; 
  checked: boolean; 
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 border border-zinc-700 bg-zinc-900 px-4">
      <input 
        type="checkbox" 
        checked={checked} 
        onChange={(e) => onChange(e.target.checked)} 
        className="h-5 w-5 accent-emerald-500" 
      />
      <span className="text-sm font-medium text-zinc-200">{label}</span>
    </label>
  );
}
