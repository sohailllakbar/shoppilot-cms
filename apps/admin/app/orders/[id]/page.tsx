// "use client";

// import Link from "next/link";
// import { useParams, useRouter } from "next/navigation";
// import { useEffect, useState } from "react";
// import { AdminLayout } from "../../components/AdminLayout";
// import { AuthGuard } from "../../components/AuthGuard";
// import { apiFetch } from "../../lib/api";
// import type { Order, OrderDetailResponse, OrderStatus } from "../types";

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
// const formatDateTime = (value: string) => {
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
// };
// const badgeClass = (styles: Record<string, string>, value: string) => styles[value] ?? fallbackBadgeStyle;
// const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

// export default function OrderDetailPage() {
//   const params = useParams<{ id: string }>();
//   const router = useRouter();
//   const orderId = params.id;
//   const [order, setOrder] = useState<Order | null>(null);
//   const [status, setStatus] = useState<OrderStatus>("pending");
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [isDeleting, setIsDeleting] = useState(false);

//   const syncOrder = (loadedOrder: Order | null) => {
//     setOrder(loadedOrder);
//     setStatus(loadedOrder?.status ?? "pending");
//   };

//   const loadOrder = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}`);
//       syncOrder(response.data?.order ?? null);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load order");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadOrder();
//   }, [orderId]);

//   const updateStatus = async () => {
//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     try {
//       const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}/status`, {
//         method: "PATCH",
//         body: JSON.stringify({ status })
//       });
//       syncOrder(response.data?.order ?? null);
//       setMessage("Order status updated.");
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to update order status");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const deleteOrder = async () => {
//     const confirmed = window.confirm("Delete this order? This removes the order record from the API.");
//     if (!confirmed) return;

//     setIsDeleting(true);
//     setMessage("");
//     setError("");
//     try {
//       await apiFetch(`/api/orders/${orderId}`, { method: "DELETE" });
//       router.replace("/orders");
//     } catch (deleteError) {
//       setError(deleteError instanceof Error ? deleteError.message : "Unable to delete order");
//     } finally {
//       setIsDeleting(false);
//     }
//   };

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <Link href="/orders" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
//                 Back to orders
//               </Link>
//               <h1 className="mt-2 text-2xl font-semibold text-slate-950">{order ? orderNumber(order) : "Order detail"}</h1>
//               <p className="mt-1 text-sm text-slate-500">{order?.customerEmail ?? "Loading order record..."}</p>
//             </div>
//             {order ? (
//               <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ${badgeClass(statusStyles, order.status)}`}>
//                 {formatLabel(order.status)}
//               </span>
//             ) : null}
//           </section>

//           {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading order...</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

//           {order ? (
//             <>
//               <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//                 <InfoCard label="Total" value={formatMoney(order.totalAmount)} />
//                 <InfoCard label="Items" value={String(order.items.length)} />
//                 <InfoCard label="Payment" value={formatLabel(order.paymentStatus)} />
//                 <InfoCard label="Created" value={formatDateTime(order.createdAt)} />
//               </section>

//               <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
//                 <div className="space-y-6">
//                   <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
//                     <div className="border-b border-slate-200 p-5">
//                       <h2 className="text-lg font-semibold text-slate-950">Order items</h2>
//                     </div>
//                     <div className="overflow-x-auto">
//                       <table className="min-w-full text-left text-sm">
//                         <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                           <tr>
//                             <th className="px-4 py-3 font-semibold">Product</th>
//                             <th className="px-4 py-3 font-semibold">Price</th>
//                             <th className="px-4 py-3 font-semibold">Qty</th>
//                             <th className="px-4 py-3 font-semibold">Total</th>
//                           </tr>
//                         </thead>
//                         <tbody className="divide-y divide-slate-100">
//                           {order.items.map((item, index) => (
//                             <tr key={`${item.product}-${index}`}>
//                               <td className="px-4 py-4">
//                                 <div className="flex items-center gap-3">
//                                   <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500">
//                                     {item.image ? (
//                                       // eslint-disable-next-line @next/next/no-img-element
//                                       <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
//                                     ) : (
//                                       item.name.slice(0, 2).toUpperCase()
//                                     )}
//                                   </div>
//                                   <div>
//                                     <p className="font-semibold text-slate-950">{item.name}</p>
//                                     <p className="mt-1 text-xs text-slate-500">{item.product}</p>
//                                   </div>
//                                 </div>
//                               </td>
//                               <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(item.price)}</td>
//                               <td className="px-4 py-4 font-medium text-slate-700">{item.quantity}</td>
//                               <td className="px-4 py-4 font-semibold text-slate-950">{formatMoney(item.total)}</td>
//                             </tr>
//                           ))}
//                         </tbody>
//                       </table>
//                     </div>
//                   </section>

//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Customer and shipping</h2>
//                     <div className="mt-5 grid gap-4 sm:grid-cols-2">
//                       <Detail label="Customer" value={order.customerName} />
//                       <Detail label="Email" value={order.customerEmail} />
//                       <Detail label="Phone" value={order.customerPhone} />
//                       <Detail label="Shipping address" value={order.shippingAddress} />
//                     </div>
//                   </section>
//                 </div>

//                 <div className="space-y-6">
//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Status</h2>
//                     <label className="mt-5 block">
//                       <span className="mb-2 block text-sm font-semibold text-slate-700">Order status</span>
//                       <select
//                         value={status}
//                         onChange={(event) => setStatus(event.target.value as OrderStatus)}
//                         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                       >
//                         {statusOptions.map((option) => (
//                           <option key={option} value={option}>
//                             {formatLabel(option)}
//                           </option>
//                         ))}
//                       </select>
//                     </label>
//                     <button
//                       type="button"
//                       disabled={isSaving || status === order.status}
//                       onClick={updateStatus}
//                       className="mt-4 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
//                     >
//                       {isSaving ? "Saving..." : "Update status"}
//                     </button>
//                   </section>

//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Payment</h2>
//                     <div className="mt-5 space-y-3">
//                       <div className="flex items-center justify-between gap-3">
//                         <span className="text-sm font-semibold text-slate-500">Status</span>
//                         <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(paymentStyles, order.paymentStatus)}`}>{formatLabel(order.paymentStatus)}</span>
//                       </div>
//                       <Detail label="Method" value={formatLabel(order.paymentMethod)} />
//                       <Detail label="Subtotal" value={formatMoney(order.subtotal)} />
//                       <Detail label="Delivery fee" value={formatMoney(order.deliveryFee)} />
//                       <Detail label="Discount" value={formatMoney(order.discount)} />
//                       <div className="border-t border-slate-200 pt-3">
//                         <Detail label="Total" value={formatMoney(order.totalAmount)} />
//                       </div>
//                     </div>
//                   </section>

//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
//                     <p className="mt-1 text-sm leading-6 text-slate-500">Delete removes the order record from the API. Use carefully when payments, invoices, or returns may reference it.</p>
//                     <button
//                       type="button"
//                       disabled={isDeleting}
//                       onClick={deleteOrder}
//                       className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       {isDeleting ? "Deleting..." : "Delete order"}
//                     </button>
//                   </section>
//                 </div>
//               </section>
//             </>
//           ) : null}
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function InfoCard({ label, value }: { label: string; value: string }) {
//   return (
//     <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-3 text-xl font-semibold capitalize text-slate-950">{value}</p>
//     </article>
//   );
// }

// function Detail({ label, value }: { label: string; value: string }) {
//   return (
//     <div>
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-1 break-words text-sm font-medium text-slate-950">{value}</p>
//     </div>
//   );
// }


// -- above original -- // 


"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { Order, OrderDetailResponse, OrderStatus } from "../types";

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
const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) 
    ? "Unknown date" 
    : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params.id;
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const syncOrder = (loadedOrder: Order | null) => {
    setOrder(loadedOrder);
    setStatus(loadedOrder?.status ?? "pending");
  };

  const loadOrder = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}`);
      syncOrder(response.data?.order ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load order");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOrder();
  }, [orderId]);

  const updateStatus = async () => {
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      syncOrder(response.data?.order ?? null);
      setMessage("Order status updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update order status");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteOrder = async () => {
    const confirmed = window.confirm("Delete this order? This action cannot be undone.");
    if (!confirmed) return;

    setIsDeleting(true);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/orders/${orderId}`, { method: "DELETE" });
      router.replace("/orders");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete order");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-9xl space-y-8 px-4 py-8">
          {/* Header */}
          <section className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/orders" className="text-emerald-400 hover:text-emerald-500 text-sm font-medium flex items-center gap-2">
                ← Back to Orders
              </Link>
              <h1 className="mt-3 text-5xl font-semibold tracking-tight text-white">
                {order ? orderNumber(order) : "Order Details"}
              </h1>
              <p className="mt-2 text-lg text-zinc-400">
                {order?.customerEmail ?? "Loading order information..."}
              </p>
            </div>
            {order && (
              <span className={`inline-flex px-6 py-3 text-sm font-semibold border  ${statusStyles[order.status]}`}>
                {formatLabel(order.status)}
              </span>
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

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-12 text-center text-zinc-400">
              Loading order details...
            </div>
          ) : order ? (
            <>
              {/* Summary Cards */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Total Amount" value={formatMoney(order.totalAmount)} />
                <InfoCard label="Total Items" value={String(order.items.length)} />
                <InfoCard label="Payment Status" value={formatLabel(order.paymentStatus)} />
                <InfoCard label="Order Date" value={formatDateTime(order.createdAt)} />
              </section>

              <section className="grid gap-8 xl:grid-cols-[1fr_380px]">
                {/* Left Column */}
                <div className="space-y-8">
                  {/* Order Items */}
                  <section className="rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
                    <div className="border-b border-zinc-800 px-8 py-6 bg-zinc-900">
                      <h2 className="text-3xl font-semibold text-white">Order Items</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-base border-collapse">
                        <thead className="bg-zinc-900 text-lg">
                          <tr className="border-b-2 border-zinc-700">
                            <th className="px-8 py-5 text-left font-semibold text-zinc-200 border-r border-zinc-700">PRODUCT</th>
                            <th className="px-8 py-5 text-right font-semibold text-zinc-200 border-r border-zinc-700">PRICE</th>
                            <th className="px-8 py-5 text-center font-semibold text-zinc-200 border-r border-zinc-700">QTY</th>
                            <th className="px-8 py-5 text-right font-semibold text-zinc-200">TOTAL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {order.items.map((item, index) => (
                            <tr key={`${item.product}-${index}`} className="hover:bg-zinc-900/70">
                              <td className="px-8 py-6 border-r border-zinc-800">
                                <div className="flex items-center gap-5">
                                  <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900">
                                    {item.image ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <div className="flex h-full w-full items-center justify-center text-xl font-bold text-zinc-500">
                                        {item.name.slice(0, 2).toUpperCase()}
                                      </div>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-white">{item.name}</p>
                                    <p className="text-sm text-zinc-500 font-mono">{item.product}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-8 py-6 text-right border-r border-zinc-800 font-medium text-white">
                                {formatMoney(item.price)}
                              </td>
                              <td className="px-8 py-6 text-center font-semibold text-emerald-400 border-r border-zinc-800">
                                {item.quantity}
                              </td>
                              <td className="px-8 py-6 text-right font-semibold text-white">
                                {formatMoney(item.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Customer & Shipping */}
                  <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold text-white mb-8">Customer & Shipping</h2>
                    <div className="grid gap-8 sm:grid-cols-2">
                      <Detail label="Customer Name" value={order.customerName} />
                      <Detail label="Email Address" value={order.customerEmail} />
                      <Detail label="Phone Number" value={order.customerPhone} />
                      <Detail label="Shipping Address" value={order.shippingAddress} />
                    </div>
                  </section>
                </div>

                {/* Right Sidebar */}
                <div className="space-y-8">
                  {/* Status Update */}
                  <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold text-white mb-6">Update Status</h2>
                    <div className="space-y-6">
                      <div>
                        <span className="block text-sm font-medium text-zinc-400 mb-2">Current Status</span>
                        <span className={`inline-flex px-6 py-2.5 text-sm font-semibold border  ${statusStyles[order.status]}`}>
                          {formatLabel(order.status)}
                        </span>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-2">New Status</label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as OrderStatus)}
                          className="h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-base text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                        >
                          {statusOptions.map((option) => (
                            <option key={option} value={option}>
                              {formatLabel(option)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={isSaving || status === order.status}
                        onClick={updateStatus}
                        className="w-full h-14 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 text-white font-semibold text-base rounded-xl transition"
                      >
                        {isSaving ? "Updating Status..." : "Update Order Status"}
                      </button>
                    </div>
                  </section>

                  {/* Payment Information */}
                  <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold text-white mb-8">Payment Details</h2>
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-400">Payment Status</span>
                        <span className={`inline-flex px-6 py-2 text-sm font-semibold border  ${paymentStyles[order.paymentStatus]}`}>
                          {formatLabel(order.paymentStatus)}
                        </span>
                      </div>
                      <Detail label="Payment Method" value={formatLabel(order.paymentMethod)} />
                      <Detail label="Subtotal" value={formatMoney(order.subtotal)} />
                      <Detail label="Delivery Fee" value={formatMoney(order.deliveryFee)} />
                      <Detail label="Discount" value={formatMoney(order.discount)} />
                      <div className="border-t border-zinc-800 pt-6">
                        <Detail label="Grand Total" value={formatMoney(order.totalAmount)} highlight />
                      </div>
                    </div>
                  </section>

                  {/* Danger Zone */}
                  <section className="rounded-xl border border-red-900/50 bg-zinc-950 p-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold text-red-400 mb-4">Danger Zone</h2>
                    <p className="text-zinc-400 text-sm leading-relaxed">
                      Deleting this order is permanent and cannot be undone. Use only when necessary.
                    </p>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={deleteOrder}
                      className="mt-6 w-full h-14 border border-red-900 hover:bg-red-950 text-red-400 font-semibold rounded-xl transition disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting Order..." : "Delete This Order"}
                    </button>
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

function Detail({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className={`mt-1 break-words text-lg ${highlight ? "font-semibold text-emerald-400" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}