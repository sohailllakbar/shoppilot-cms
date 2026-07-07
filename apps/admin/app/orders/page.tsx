// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import type { Order, OrderListResponse, OrderStatus } from "./types";

// const statusOptions: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

// const statusStyles: Record<string, string> = {
//   pending: "bg-amber-50 text-amber-700 ring-amber-200",
//   confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
//   processing: "bg-blue-50 text-blue-700 ring-blue-200",
//   shipped: "bg-violet-50 text-violet-700 ring-violet-200",
//   delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
//   cancelled: "bg-red-50 text-red-700 ring-red-200"
// };

// const paymentStyles: Record<string, string> = {
//   unpaid: "bg-amber-50 text-amber-700 ring-amber-200",
//   paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
//   failed: "bg-red-50 text-red-700 ring-red-200",
//   refunded: "bg-violet-50 text-violet-700 ring-violet-200"
// };

// const fallbackBadgeStyle = "bg-slate-100 text-slate-700 ring-slate-200";
// const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
// const formatLabel = (value: string) => value.replaceAll("_", " ");
// const formatDate = (value: string) => {
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
// };
// const badgeClass = (styles: Record<string, string>, value: string) => styles[value] ?? fallbackBadgeStyle;
// const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

// export default function OrdersPage() {
//   const [orders, setOrders] = useState<Order[]>([]);
//   const [search, setSearch] = useState("");
//   const [status, setStatus] = useState("");
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalOrders, setTotalOrders] = useState(0);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState("");

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: "10" });
//     if (search.trim()) params.set("search", search.trim());
//     if (status) params.set("status", status);
//     return params.toString();
//   }, [page, search, status]);

//   const loadOrders = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<OrderListResponse>(`/api/orders?${query}`);
//       setOrders(response.data?.orders ?? []);
//       setTotalPages(response.data?.pagination.totalPages || 1);
//       setTotalOrders(response.data?.pagination.total ?? 0);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load orders");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadOrders();
//   }, [query]);

//   const pageRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
//   const pendingOnPage = orders.filter((order) => order.status === "pending").length;
//   const deliveredOnPage = orders.filter((order) => order.status === "delivered").length;

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <p className="text-sm font-semibold uppercase text-slate-500">Orders</p>
//               <h1 className="mt-1 text-2xl font-semibold text-slate-950">Order Management</h1>
//               <p className="mt-1 text-sm text-slate-500">Track customer orders, fulfillment status, and payment state.</p>
//             </div>
//             <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
//               Back to dashboard
//             </Link>
//           </section>

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <SummaryCard label="Total orders" value={String(totalOrders)} />
//             <SummaryCard label="Page revenue" value={formatMoney(pageRevenue)} />
//             <SummaryCard label="Pending on page" value={String(pendingOnPage)} />
//             <SummaryCard label="Delivered on page" value={String(deliveredOnPage)} />
//           </section>

//           <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
//             <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px]">
//               <input
//                 value={search}
//                 onChange={(event) => {
//                   setSearch(event.target.value);
//                   setPage(1);
//                 }}
//                 placeholder="Search customer name, email, or phone"
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               />
//               <select
//                 value={status}
//                 onChange={(event) => {
//                   setStatus(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All statuses</option>
//                 {statusOptions.map((option) => (
//                   <option key={option} value={option}>
//                     {formatLabel(option)}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             {error ? <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</div> : null}

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-left text-sm">
//                 <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Order</th>
//                     <th className="px-4 py-3 font-semibold">Customer</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                     <th className="px-4 py-3 font-semibold">Payment</th>
//                     <th className="px-4 py-3 font-semibold">Items</th>
//                     <th className="px-4 py-3 font-semibold">Total</th>
//                     <th className="px-4 py-3 font-semibold">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
//                         Loading orders...
//                       </td>
//                     </tr>
//                   ) : orders.length ? (
//                     orders.map((order) => (
//                       <tr key={order._id} className="hover:bg-slate-50">
//                         <td className="px-4 py-4">
//                           <p className="font-semibold text-slate-950">{orderNumber(order)}</p>
//                           <p className="mt-1 text-slate-500">{formatDate(order.createdAt)}</p>
//                         </td>
//                         <td className="px-4 py-4">
//                           <p className="font-semibold text-slate-950">{order.customerName}</p>
//                           <p className="mt-1 text-slate-500">{order.customerEmail}</p>
//                         </td>
//                         <td className="px-4 py-4">
//                           <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(statusStyles, order.status)}`}>
//                             {formatLabel(order.status)}
//                           </span>
//                         </td>
//                         <td className="px-4 py-4">
//                           <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(paymentStyles, order.paymentStatus)}`}>
//                             {formatLabel(order.paymentStatus)}
//                           </span>
//                           <p className="mt-1 text-xs capitalize text-slate-500">{formatLabel(order.paymentMethod)}</p>
//                         </td>
//                         <td className="px-4 py-4 font-medium text-slate-700">{order.items.length}</td>
//                         <td className="px-4 py-4 font-semibold text-slate-950">{formatMoney(order.totalAmount)}</td>
//                         <td className="px-4 py-4">
//                           <Link href={`/orders/${order._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                             View
//                           </Link>
//                         </td>
//                       </tr>
//                     ))
//                   ) : (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
//                         No orders found.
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

// function SummaryCard({ label, value }: { label: string; value: string }) {
//   return (
//     <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
//     </article>
//   );
// }


// -- original code --// 

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Order, OrderListResponse, OrderStatus } from "./types";

const statusOptions: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  confirmed: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  processing: "border-blue-500/50 bg-blue-500/10 text-blue-400",
  shipped: "border-violet-500/50 bg-violet-500/10 text-violet-400",
  delivered: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  cancelled: "border-red-500/50 bg-red-500/10 text-red-400",
};

const paymentStyles: Record<string, string> = {
  unpaid: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  failed: "border-red-500/50 bg-red-500/10 text-red-400",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-400",
};

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ").toUpperCase();
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) 
    ? "Unknown date" 
    : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

export default function OrdersPage() {
  const toast = useAdminToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    return params.toString();
  }, [page, search, status]);

  const loadOrders = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<OrderListResponse>(`/api/orders?${query}`);
      setOrders(response.data?.orders ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalOrders(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      const loadMessage = loadError instanceof Error ? loadError.message : "Unable to load orders";
      setError(loadMessage);
      toast.error(loadMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [query]);

  const pageRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const pendingOnPage = orders.filter((order) => order.status === "pending").length;
  const deliveredOnPage = orders.filter((order) => order.status === "delivered").length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Sales</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Order Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Track customer orders, update fulfillment status, and monitor revenue.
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
            <SummaryCard label="Total Orders" value={String(totalOrders)} />
            <SummaryCard label="Page Revenue" value={formatMoney(pageRevenue)} />
            <SummaryCard label="Pending on Page" value={String(pendingOnPage)} />
            <SummaryCard label="Delivered on Page" value={String(deliveredOnPage)} />
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}

          {/* ==================== BEAUTIFUL ORDERS TABLE ==================== */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">All Orders</h2>
                <p className="mt-1 text-sm text-zinc-400">Complete order fulfillment and tracking</p>
              </div>
            </div>

            {/* Filters */}
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 lg:grid-cols-[minmax(240px,1fr)_220px]">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by customer name, email, phone or order number..."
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
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {formatLabel(option)}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1080px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Order</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Customer</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Payment</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Items</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Total</th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-20 text-center text-zinc-400">
                        Loading orders...
                      </td>
                    </tr>
                  ) : orders.length > 0 ? (
                    orders.map((order) => (
                      <tr key={order._id} className="group transition-all duration-200 hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <p className="font-semibold text-white">{orderNumber(order)}</p>
                          <p className="mt-1 text-xs text-zinc-500">{formatDate(order.createdAt)}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <p className="max-w-[240px] truncate font-semibold text-white" title={order.customerName}>{order.customerName}</p>
                          <p className="mt-1 max-w-[240px] truncate text-xs text-zinc-500" title={order.customerEmail}>{order.customerEmail}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${statusStyles[order.status] || ""}`}>
                            {formatLabel(order.status)}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${paymentStyles[order.paymentStatus] || ""}`}>
                            {formatLabel(order.paymentStatus)}
                          </span>
                          <p className="text-xs text-zinc-500 mt-1 capitalize">{formatLabel(order.paymentMethod)}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-emerald-400">
                          {order.items.length}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-right font-semibold text-white">
                          {formatMoney(order.totalAmount)}
                        </td>
                        <td className="px-5 py-5 text-center">
                          <Link
                            href={`/orders/${order._id}`}
                            className="inline-flex h-10 items-center border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-5 py-20 text-center text-zinc-400">
                        No orders found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {orders.length} of {totalOrders} orders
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
