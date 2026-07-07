// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import type { Customer, CustomerListResponse, CustomerSummaryResponse } from "./types";

// const formatMoney = (value?: number | null) => `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;

// const customerInitials = (customer: Customer) => {
//   const name = customer.name?.trim() || customer.email?.trim() || "Customer";
//   return name
//     .split(/\s+/)
//     .slice(0, 2)
//     .map((part) => part[0])
//     .join("")
//     .toUpperCase();
// };

// const statusStyles: Record<string, string> = {
//   active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
//   blocked: "bg-red-50 text-red-700 ring-red-200"
// };

// export default function CustomersPage() {
//   const [customers, setCustomers] = useState<Customer[]>([]);
//   const [summary, setSummary] = useState<CustomerSummaryResponse["summary"] | null>(null);
//   const [search, setSearch] = useState("");
//   const [appliedSearch, setAppliedSearch] = useState("");
//   const [status, setStatus] = useState("");
//   const [tag, setTag] = useState("");
//   const [appliedTag, setAppliedTag] = useState("");
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState("");

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: "10" });
//     if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
//     if (status) params.set("status", status);
//     if (appliedTag.trim()) params.set("tag", appliedTag.trim());
//     return params.toString();
//   }, [page, appliedSearch, status, appliedTag]);

//   const loadCustomers = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const [listResponse, summaryResponse] = await Promise.all([
//         apiFetch<CustomerListResponse>(`/api/customers?${query}`),
//         apiFetch<CustomerSummaryResponse>("/api/customers/summary")
//       ]);
//       setCustomers(listResponse.data?.customers ?? []);
//       setTotalPages(Math.max(1, listResponse.data?.pagination.totalPages || 1));
//       setSummary(summaryResponse.data?.summary ?? null);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load customers");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadCustomers();
//   }, [query]);

//   const handleSearch = (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setAppliedSearch(search.trim());
//     setAppliedTag(tag.trim());
//     setPage(1);
//   };

//   const clearFilters = () => {
//     setSearch("");
//     setAppliedSearch("");
//     setStatus("");
//     setTag("");
//     setAppliedTag("");
//     setPage(1);
//   };

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <p className="text-sm font-semibold uppercase text-slate-500">Customers</p>
//               <h1 className="mt-1 text-2xl font-semibold text-slate-950">Customer Management</h1>
//               <p className="mt-1 text-sm text-slate-500">Search customers, review activity, update notes, and manage access.</p>
//             </div>
//             <Link
//               href="/dashboard"
//               className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
//             >
//               Back to dashboard
//             </Link>
//           </section>

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <p className="text-sm font-semibold text-slate-500">Total customers</p>
//               <p className="mt-3 text-3xl font-semibold text-slate-950">{summary?.totalCustomers ?? 0}</p>
//             </article>
//             <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <p className="text-sm font-semibold text-slate-500">Active</p>
//               <p className="mt-3 text-3xl font-semibold text-emerald-700">{summary?.activeCustomers ?? 0}</p>
//             </article>
//             <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <p className="text-sm font-semibold text-slate-500">Orders</p>
//               <p className="mt-3 text-3xl font-semibold text-slate-950">{summary?.totalOrders ?? 0}</p>
//             </article>
//             <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//               <p className="text-sm font-semibold text-slate-500">Revenue</p>
//               <p className="mt-3 text-2xl font-semibold text-slate-950">{formatMoney(summary?.totalRevenue ?? 0)}</p>
//             </article>
//           </section>

//           <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
//             <form className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[minmax(0,1fr)_180px_180px_auto_auto]" onSubmit={handleSearch}>
//               <input
//                 aria-label="Search customers by name or email"
//                 value={search}
//                 onChange={(event) => setSearch(event.target.value)}
//                 placeholder="Search by name or email"
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               />
//               <select
//                 aria-label="Filter by customer status"
//                 value={status}
//                 onChange={(event) => {
//                   setStatus(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All statuses</option>
//                 <option value="active">Active</option>
//                 <option value="blocked">Blocked</option>
//               </select>
//               <input
//                 aria-label="Filter customers by tag"
//                 value={tag}
//                 onChange={(event) => setTag(event.target.value)}
//                 placeholder="Tag filter"
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               />
//               <button type="submit" className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800">
//                 Search
//               </button>
//               <button
//                 type="button"
//                 onClick={clearFilters}
//                 className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
//               >
//                 Clear
//               </button>
//             </form>

//             {error ? <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</div> : null}

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-left text-sm">
//                 <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Customer</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                     <th className="px-4 py-3 font-semibold">Orders</th>
//                     <th className="px-4 py-3 font-semibold">Spent</th>
//                     <th className="px-4 py-3 font-semibold">Tags</th>
//                     <th className="px-4 py-3 font-semibold">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         Loading customers...
//                       </td>
//                     </tr>
//                   ) : customers.length ? (
//                     customers.map((customer) => (
//                       <tr key={customer.id} className="hover:bg-slate-50">
//                         <td className="px-4 py-4">
//                           <div className="flex min-w-64 items-center gap-3">
//                             <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white">
//                               {customerInitials(customer)}
//                             </div>
//                             <div className="min-w-0">
//                               <p className="truncate font-semibold text-slate-950">{customer.name || "Unnamed customer"}</p>
//                               <p className="mt-1 truncate text-slate-500">{customer.email}</p>
//                             </div>
//                           </div>
//                         </td>
//                         <td className="px-4 py-4">
//                           <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${statusStyles[customer.status] ?? statusStyles.active}`}>
//                             {customer.status}
//                           </span>
//                         </td>
//                         <td className="px-4 py-4 font-medium text-slate-700">{customer.stats?.totalOrders ?? 0}</td>
//                         <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(customer.stats?.totalSpent)}</td>
//                         <td className="px-4 py-4">
//                           <div className="flex max-w-xs flex-wrap gap-1.5">
//                             {customer.profile?.tags?.length ? (
//                               customer.profile.tags.map((item) => (
//                                 <span key={item} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
//                                   {item}
//                                 </span>
//                               ))
//                             ) : (
//                               <span className="text-slate-400">No tags</span>
//                             )}
//                           </div>
//                         </td>
//                         <td className="px-4 py-4">
//                           <Link href={`/customers/${customer.id}`} className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                             View
//                           </Link>
//                         </td>
//                       </tr>
//                     ))
//                   ) : (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         No customers found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
//               <p className="text-sm text-slate-500">
//                 Page {page} of {totalPages}
//               </p>
//               <div className="flex gap-2">
//                 <button
//                   type="button"
//                   disabled={page <= 1}
//                   onClick={() => setPage((value) => Math.max(1, value - 1))}
//                   className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
//                   Previous
//                 </button>
//                 <button
//                   type="button"
//                   disabled={page >= totalPages}
//                   onClick={() => setPage((value) => value + 1)}
//                   className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
//                 >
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


// -- above original -- // 



"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Customer, CustomerListResponse, CustomerSummaryResponse } from "./types";

const formatMoney = (value?: number | null) => 
  `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;

const customerInitials = (customer: Customer) => {
  const name = customer.name?.trim() || customer.email?.trim() || "Customer";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  blocked: "border-red-500/50 bg-red-500/10 text-red-400",
};

export default function CustomersPage() {
  const toast = useAdminToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [summary, setSummary] = useState<CustomerSummaryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tag, setTag] = useState("");
  const [appliedTag, setAppliedTag] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
    if (status) params.set("status", status);
    if (appliedTag.trim()) params.set("tag", appliedTag.trim());
    return params.toString();
  }, [page, appliedSearch, status, appliedTag]);

  const loadCustomers = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        apiFetch<CustomerListResponse>(`/api/customers?${query}`),
        apiFetch<CustomerSummaryResponse>("/api/customers/summary")
      ]);
      setCustomers(listResponse.data?.customers ?? []);
      setTotalPages(Math.max(1, listResponse.data?.pagination.totalPages || 1));
      setSummary(summaryResponse.data?.summary ?? null);
    } catch (loadError) {
      const loadMessage = loadError instanceof Error ? loadError.message : "Unable to load customers";
      setError(loadMessage);
      toast.error(loadMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, [query]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedSearch(search.trim());
    setAppliedTag(tag.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setAppliedSearch("");
    setStatus("");
    setTag("");
    setAppliedTag("");
    setPage(1);
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">CRM</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Customer Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Manage customers, track activity, and monitor lifetime value.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-11 w-fit items-center border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total Customers" value={String(summary?.totalCustomers ?? 0)} />
            <SummaryCard label="Active Customers" value={String(summary?.activeCustomers ?? 0)} />
            <SummaryCard label="Total Orders" value={String(summary?.totalOrders ?? 0)} />
            <SummaryCard label="Total Revenue" value={formatMoney(summary?.totalRevenue)} />
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}

          {/* ==================== BEAUTIFUL CUSTOMERS TABLE ==================== */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">All Customers</h2>
                <p className="mt-1 text-sm text-zinc-400">Complete customer database and analytics</p>
              </div>
            </div>

            {/* Filters */}
            <form 
              className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(240px,1fr)_180px_180px_110px_110px]" 
              onSubmit={handleSearch}
            >
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
              <input
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Filter by tag..."
                className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
              <button 
                type="submit" 
                className="h-11 bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                Search
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="h-11 border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900"
              >
                Clear
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="min-w-[1080px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Customer</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Orders</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-right font-semibold text-zinc-200">Spent</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Tags</th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        Loading customers...
                      </td>
                    </tr>
                  ) : customers.length > 0 ? (
                    customers.map((customer) => (
                      <tr key={customer.id} className="group transition-all duration-200 hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-sm font-bold text-zinc-400">
                              {customerInitials(customer)}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[260px] truncate font-semibold text-white" title={customer.name || "Unnamed Customer"}>
                                {customer.name || "Unnamed Customer"}
                              </p>
                              <p className="max-w-[260px] truncate text-xs text-zinc-500" title={customer.email}>{customer.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${statusStyles[customer.status] || statusStyles.active}`}>
                            {customer.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-emerald-400">
                          {customer.stats?.totalOrders ?? 0}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-right font-semibold text-white">
                          {formatMoney(customer.stats?.totalSpent)}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="flex flex-wrap gap-2">
                            {customer.profile?.tags?.length ? (
                              customer.profile.tags.map((item, i) => (
                                <span key={i} className="inline-flex border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs text-zinc-300">
                                  {item}
                                </span>
                              ))
                            ) : (
                              <span className="text-zinc-500 text-sm">No tags</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-5 text-center">
                          <Link
                            href={`/customers/${customer.id}`}
                            className="inline-flex h-10 items-center border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        No customers found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {customers.length} customers
              </p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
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

/* ==================== DARK THEME COMPONENTS ==================== */

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}
