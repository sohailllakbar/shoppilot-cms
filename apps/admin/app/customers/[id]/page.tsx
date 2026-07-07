// "use client";

// import Link from "next/link";
// import { useParams } from "next/navigation";
// import { useEffect, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../../components/AdminLayout";
// import { AuthGuard } from "../../components/AuthGuard";
// import { apiFetch } from "../../lib/api";
// import type { Customer, CustomerDetailResponse } from "../types";

// type CustomerCollection<T> = Record<string, T[]>;

// const formatMoney = (value?: number | null) => `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;

// const tagsToText = (tags?: string[]) => (tags?.length ? tags.join(", ") : "");

// const customerInitials = (customer: Customer) => {
//   const name = customer.name?.trim() || customer.email?.trim() || "Customer";
//   return name
//     .split(/\s+/)
//     .slice(0, 2)
//     .map((part) => part[0])
//     .join("")
//     .toUpperCase();
// };

// export default function CustomerDetailPage() {
//   const params = useParams<{ id: string }>();
//   const customerId = params.id;
//   const [customer, setCustomer] = useState<Customer | null>(null);
//   const [orders, setOrders] = useState<unknown[]>([]);
//   const [invoices, setInvoices] = useState<unknown[]>([]);
//   const [returns, setReturns] = useState<unknown[]>([]);
//   const [reviews, setReviews] = useState<unknown[]>([]);
//   const [phone, setPhone] = useState("");
//   const [tags, setTags] = useState("");
//   const [internalNotes, setInternalNotes] = useState("");
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [relatedWarning, setRelatedWarning] = useState("");
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [isStatusSaving, setIsStatusSaving] = useState(false);

//   const loadCustomer = async () => {
//     setIsLoading(true);
//     setError("");
//     setRelatedWarning("");
//     try {
//       const customerResponse = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`);
//       const loadedCustomer = customerResponse.data?.customer ?? null;
//       setCustomer(loadedCustomer);
//       setPhone(loadedCustomer?.profile?.phone ?? "");
//       setTags(tagsToText(loadedCustomer?.profile?.tags));
//       setInternalNotes(loadedCustomer?.profile?.internalNotes ?? "");

//       const [ordersResponse, invoicesResponse, returnsResponse, reviewsResponse] = await Promise.allSettled([
//         apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/orders`),
//         apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/invoices`),
//         apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/returns`),
//         apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/reviews`)
//       ]);

//       setOrders(ordersResponse.status === "fulfilled" ? ordersResponse.value.data?.orders ?? [] : []);
//       setInvoices(invoicesResponse.status === "fulfilled" ? invoicesResponse.value.data?.invoices ?? [] : []);
//       setReturns(returnsResponse.status === "fulfilled" ? returnsResponse.value.data?.requests ?? [] : []);
//       setReviews(reviewsResponse.status === "fulfilled" ? reviewsResponse.value.data?.reviews ?? [] : []);
//       if ([ordersResponse, invoicesResponse, returnsResponse, reviewsResponse].some((response) => response.status === "rejected")) {
//         setRelatedWarning("Customer profile loaded, but some related records could not be loaded.");
//       }
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load customer");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadCustomer();
//   }, [customerId]);

//   const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       const normalizedTags = tags
//         .split(",")
//         .map((tag) => tag.trim())
//         .filter(Boolean);
//       const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`, {
//         method: "PATCH",
//         body: JSON.stringify({
//           phone: phone.trim(),
//           tags: normalizedTags,
//           internalNotes: internalNotes.trim()
//         })
//       });
//       const updatedCustomer = response.data?.customer ?? null;
//       setCustomer(updatedCustomer);
//       setPhone(updatedCustomer?.profile?.phone ?? "");
//       setTags(tagsToText(updatedCustomer?.profile?.tags));
//       setInternalNotes(updatedCustomer?.profile?.internalNotes ?? "");
//       setMessage("Customer profile updated.");
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to save customer");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const updateStatus = async (status: "active" | "blocked") => {
//     setMessage("");
//     setError("");
//     setIsStatusSaving(true);
//     try {
//       const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}/status`, {
//         method: "PATCH",
//         body: JSON.stringify({
//           status,
//           reason: status === "blocked" ? "Blocked from admin customer screen." : "Activated from admin customer screen."
//         })
//       });
//       setCustomer(response.data?.customer ?? null);
//       setMessage(status === "blocked" ? "Customer blocked." : "Customer activated.");
//     } catch (statusError) {
//       setError(statusError instanceof Error ? statusError.message : "Unable to update customer status");
//     } finally {
//       setIsStatusSaving(false);
//     }
//   };

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <Link href="/customers" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
//                 Back to customers
//               </Link>
//               <h1 className="mt-2 text-2xl font-semibold text-slate-950">{customer?.name || "Customer detail"}</h1>
//               <p className="mt-1 text-sm text-slate-500">{customer?.email ?? "Loading customer profile..."}</p>
//             </div>
//             {customer ? (
//               <div className="flex flex-wrap gap-2">
//                 <button
//                   type="button"
//                   onClick={() => updateStatus("active")}
//                   disabled={customer.status === "active" || isStatusSaving}
//                   className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
//                   {isStatusSaving ? "Updating..." : "Activate"}
//                 </button>
//                 <button
//                   type="button"
//                   onClick={() => updateStatus("blocked")}
//                   disabled={customer.status === "blocked" || isStatusSaving}
//                   className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
//                   {isStatusSaving ? "Updating..." : "Block"}
//                 </button>
//               </div>
//             ) : null}
//           </div>

//           {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading customer...</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
//           {relatedWarning ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-700">{relatedWarning}</div> : null}
//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

//           {customer ? (
//             <>
//               <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//                 <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                   <p className="text-sm font-semibold text-slate-500">Orders</p>
//                   <p className="mt-3 text-3xl font-semibold text-slate-950">{customer.stats?.totalOrders ?? 0}</p>
//                 </article>
//                 <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                   <p className="text-sm font-semibold text-slate-500">Total spent</p>
//                   <p className="mt-3 text-2xl font-semibold text-slate-950">{formatMoney(customer.stats?.totalSpent)}</p>
//                 </article>
//                 <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                   <p className="text-sm font-semibold text-slate-500">Returns</p>
//                   <p className="mt-3 text-3xl font-semibold text-slate-950">{customer.stats?.totalReturns ?? 0}</p>
//                 </article>
//                 <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                   <p className="text-sm font-semibold text-slate-500">Status</p>
//                   <p className="mt-3 text-2xl font-semibold capitalize text-slate-950">{customer.status}</p>
//                 </article>
//               </section>

//               <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
//                 <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveProfile}>
//                   <div className="flex items-center gap-3">
//                     <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-950 text-sm font-bold text-white">
//                       {customerInitials(customer)}
//                     </div>
//                     <div>
//                       <h2 className="text-lg font-semibold text-slate-950">Profile notes</h2>
//                       <p className="mt-1 text-sm text-slate-500">Private CRM details for the admin team.</p>
//                     </div>
//                   </div>
//                   <div className="mt-5 space-y-4">
//                     <div>
//                       <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="phone">
//                         Phone
//                       </label>
//                       <input
//                         id="phone"
//                         value={phone}
//                         onChange={(event) => setPhone(event.target.value)}
//                         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                       />
//                     </div>
//                     <div>
//                       <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="tags">
//                         Tags
//                       </label>
//                       <input
//                         id="tags"
//                         value={tags}
//                         onChange={(event) => setTags(event.target.value)}
//                         placeholder="vip, repeat-buyer"
//                         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                       />
//                     </div>
//                     <div>
//                       <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="internalNotes">
//                         Internal notes
//                       </label>
//                       <textarea
//                         id="internalNotes"
//                         value={internalNotes}
//                         onChange={(event) => setInternalNotes(event.target.value)}
//                         rows={5}
//                         className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                       />
//                     </div>
//                   </div>
//                   <button
//                     type="submit"
//                     disabled={isSaving}
//                     className="mt-5 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
//                   >
//                     {isSaving ? "Saving..." : "Save profile"}
//                   </button>
//                 </form>

//                 <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                   <h2 className="text-lg font-semibold text-slate-950">Related records</h2>
//                   <div className="mt-5 grid gap-3 sm:grid-cols-2">
//                     <RecordCard label="Orders" count={orders.length} />
//                     <RecordCard label="Invoices" count={invoices.length} />
//                     <RecordCard label="Returns" count={returns.length} />
//                     <RecordCard label="Reviews" count={reviews.length} />
//                   </div>
//                 </div>
//               </section>
//             </>
//           ) : null}
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function RecordCard({ label, count }: { label: string; count: number }) {
//   return (
//     <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-2 text-2xl font-semibold text-slate-950">{count}</p>
//     </div>
//   );
// }



// -- above original -- // 


"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { Customer, CustomerDetailResponse } from "../types";

type CustomerCollection<T> = Record<string, T[]>;

const formatMoney = (value?: number | null) => 
  `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;

const tagsToText = (tags?: string[]) => (tags?.length ? tags.join(", ") : "");

const customerInitials = (customer: Customer) => {
  const name = customer.name?.trim() || customer.email?.trim() || "Customer";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<unknown[]>([]);
  const [invoices, setInvoices] = useState<unknown[]>([]);
  const [returns, setReturns] = useState<unknown[]>([]);
  const [reviews, setReviews] = useState<unknown[]>([]);
  const [phone, setPhone] = useState("");
  const [tags, setTags] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [relatedWarning, setRelatedWarning] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isStatusSaving, setIsStatusSaving] = useState(false);

  const loadCustomer = async () => {
    setIsLoading(true);
    setError("");
    setRelatedWarning("");
    try {
      const customerResponse = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`);
      const loadedCustomer = customerResponse.data?.customer ?? null;
      setCustomer(loadedCustomer);
      setPhone(loadedCustomer?.profile?.phone ?? "");
      setTags(tagsToText(loadedCustomer?.profile?.tags));
      setInternalNotes(loadedCustomer?.profile?.internalNotes ?? "");

      const [ordersResponse, invoicesResponse, returnsResponse, reviewsResponse] = await Promise.allSettled([
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/orders`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/invoices`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/returns`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/reviews`)
      ]);

      setOrders(ordersResponse.status === "fulfilled" ? ordersResponse.value.data?.orders ?? [] : []);
      setInvoices(invoicesResponse.status === "fulfilled" ? invoicesResponse.value.data?.invoices ?? [] : []);
      setReturns(returnsResponse.status === "fulfilled" ? returnsResponse.value.data?.requests ?? [] : []);
      setReviews(reviewsResponse.status === "fulfilled" ? reviewsResponse.value.data?.reviews ?? [] : []);

      if ([ordersResponse, invoicesResponse, returnsResponse, reviewsResponse].some((r) => r.status === "rejected")) {
        setRelatedWarning("Customer profile loaded, but some related records could not be loaded.");
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load customer");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomer();
  }, [customerId]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const normalizedTags = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`, {
        method: "PATCH",
        body: JSON.stringify({
          phone: phone.trim(),
          tags: normalizedTags,
          internalNotes: internalNotes.trim()
        })
      });
      const updatedCustomer = response.data?.customer ?? null;
      setCustomer(updatedCustomer);
      setPhone(updatedCustomer?.profile?.phone ?? "");
      setTags(tagsToText(updatedCustomer?.profile?.tags));
      setInternalNotes(updatedCustomer?.profile?.internalNotes ?? "");
      setMessage("Customer profile updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save customer");
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (status: "active" | "blocked") => {
    setMessage("");
    setError("");
    setIsStatusSaving(true);
    try {
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          reason: status === "blocked" 
            ? "Blocked from admin panel." 
            : "Activated from admin panel."
        })
      });
      setCustomer(response.data?.customer ?? null);
      setMessage(status === "blocked" ? "Customer has been blocked." : "Customer has been activated.");
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update customer status");
    } finally {
      setIsStatusSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-9xl space-y-8 px-4 py-8">
          {/* Header */}
          <section className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-8 shadow-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/customers" className="text-emerald-400 hover:text-emerald-500 text-sm font-medium flex items-center gap-2">
                ← Back to Customers
              </Link>
              <h1 className="mt-3 text-5xl font-semibold tracking-tight text-white">
                {customer?.name || "Customer Details"}
              </h1>
              <p className="mt-2 text-lg text-zinc-400">
                {customer?.email ?? "Loading customer profile..."}
              </p>
            </div>

            {customer && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => updateStatus("active")}
                  disabled={customer.status === "active" || isStatusSaving}
                  className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-6 py-3 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50 transition"
                >
                  {isStatusSaving ? "Updating..." : "Activate"}
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus("blocked")}
                  disabled={customer.status === "blocked" || isStatusSaving}
                  className="rounded-xl border border-red-500/50 bg-red-500/10 px-6 py-3 text-sm font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition"
                >
                  {isStatusSaving ? "Updating..." : "Block"}
                </button>
              </div>
            )}
          </section>

          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-emerald-400">
              {message}
            </div>
          )}
          {relatedWarning && (
            <div className="rounded-3xl border border-amber-900/50 bg-amber-950/50 p-5 text-amber-400">
              {relatedWarning}
            </div>
          )}

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-12 text-center text-zinc-400">
              Loading customer profile...
            </div>
          ) : customer ? (
            <>
              {/* Summary Cards */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Total Orders" value={String(customer.stats?.totalOrders ?? 0)} />
                <InfoCard label="Total Spent" value={formatMoney(customer.stats?.totalSpent)} />
                <InfoCard label="Total Returns" value={String(customer.stats?.totalReturns ?? 0)} />
                <InfoCard label="Current Status" value={customer.status.toUpperCase()} />
              </section>

              <section className="grid gap-8 xl:grid-cols-[1fr_420px]">
                {/* Profile Form */}
                <form 
                  className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl" 
                  onSubmit={saveProfile}
                >
                  <div className="flex items-center gap-5 mb-8">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-zinc-800 text-4xl font-bold text-zinc-400 border border-zinc-700">
                      {customerInitials(customer)}
                    </div>
                    <div>
                      <h2 className="text-3xl font-semibold text-white">Profile Information</h2>
                      <p className="text-zinc-400">Private notes and details visible only to admin team.</p>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Phone Number</label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-base text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Tags (comma separated)</label>
                      <input
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        placeholder="vip, repeat-buyer, wholesale"
                        className="h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-base text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Internal Notes</label>
                      <textarea
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        rows={6}
                        className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-4 text-base text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 resize-y"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="mt-8 w-full h-14 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 text-white font-semibold text-base rounded-xl transition"
                  >
                    {isSaving ? "Saving Profile..." : "Save Profile Changes"}
                  </button>
                </form>

                {/* Related Records */}
                <div className="space-y-8">
                  <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold text-white mb-8">Related Records</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <RecordCard label="Orders" count={orders.length} />
                      <RecordCard label="Invoices" count={invoices.length} />
                      <RecordCard label="Returns" count={returns.length} />
                      <RecordCard label="Reviews" count={reviews.length} />
                    </div>
                  </section>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK THEME COMPONENTS ==================== */

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-xl hover:border-zinc-700 transition">
      <p className="text-base font-medium text-zinc-300">{label}</p>
      <p className="mt-5 text-4xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function RecordCard({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 hover:border-zinc-700 transition">
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className="mt-4 text-5xl font-semibold text-white">{count}</p>
    </div>
  );
}
