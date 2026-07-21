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
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  confirmed: "border-sky-500/50 bg-sky-500/10 text-sky-300",
  processing: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  shipped: "border-violet-500/50 bg-violet-500/10 text-violet-300",
  delivered: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
  cancelled: "border-red-500/50 bg-red-500/10 text-red-300"
};

const paymentStyles: Record<string, string> = {
  unpaid: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
  failed: "border-red-500/50 bg-red-500/10 text-red-300",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-300"
};

const fallbackBadgeStyle = "border-zinc-700 bg-zinc-800 text-zinc-300";
const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const badgeClass = (styles: Record<string, string>, value: string) => styles[value] ?? fallbackBadgeStyle;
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
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <Link href="/orders" className="text-sm font-semibold text-zinc-500 transition hover:text-emerald-400">
                  Back to orders
                </Link>
                <p className="font-admin-mono mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Sales / Order Detail</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {order ? orderNumber(order) : "Order Details"}
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  {order?.customerEmail ?? "Loading order information..."}
                </p>
              </div>

              {order ? (
                <span className={`inline-flex h-11 w-fit items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(statusStyles, order.status)}`}>
                  {formatLabel(order.status)}
                </span>
              ) : null}
            </div>
          </section>

          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}
          {message ? <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-sm font-semibold text-emerald-400">{message}</div> : null}

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">
              Loading order details...
            </div>
          ) : order ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Total Amount" value={formatMoney(order.totalAmount)} />
                <InfoCard label="Total Items" value={String(order.items.length)} />
                <InfoCard label="Payment Status" value={formatLabel(order.paymentStatus)} />
                <InfoCard label="Order Date" value={formatDateTime(order.createdAt)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
                <div className="space-y-5">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Order items</h2>
                      <p className="mt-1 text-sm text-zinc-400">Products purchased in this order.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-left text-sm">
                        <thead className="border-b border-zinc-800 bg-zinc-900/70 text-xs uppercase tracking-wide text-zinc-500">
                          <tr>
                            <th className="px-5 py-4 font-semibold">Product</th>
                            <th className="px-5 py-4 text-right font-semibold">Price</th>
                            <th className="px-5 py-4 text-center font-semibold">Qty</th>
                            <th className="px-5 py-4 text-right font-semibold">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {order.items.map((item, index) => (
                            <tr key={`${item.product}-${index}`} className="transition hover:bg-zinc-900/70">
                              <td className="min-w-[260px] px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-500">
                                    {item.image ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                                    ) : (
                                      item.name.slice(0, 2).toUpperCase()
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-white">{item.name}</p>
                                    <p className="font-admin-mono mt-1 truncate text-xs text-zinc-500">{item.product}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-right font-admin-mono font-medium text-zinc-300">{formatMoney(item.price)}</td>
                              <td className="px-5 py-4 text-center font-admin-mono font-semibold text-emerald-300">{item.quantity}</td>
                              <td className="px-5 py-4 text-right font-admin-mono font-semibold text-white">{formatMoney(item.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Customer & shipping</h2>
                      <p className="mt-1 text-sm text-zinc-400">Customer contact and delivery destination.</p>
                    </div>
                    <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                      <Detail label="Customer Name" value={order.customerName} />
                      <Detail label="Email Address" value={order.customerEmail} />
                      <Detail label="Phone Number" value={order.customerPhone} />
                      <Detail label="Shipping Address" value={order.shippingAddress} />
                    </div>
                  </section>
                </div>

                <div className="space-y-5">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Update status</h2>
                      <p className="mt-1 text-sm text-zinc-400">Move this order through fulfillment.</p>
                    </div>
                    <div className="space-y-5 p-5">
                      <div className="flex flex-col gap-2">
                        <span className="text-sm font-semibold text-zinc-300">Current status</span>
                        <span className={`inline-flex h-10 w-fit items-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(statusStyles, order.status)}`}>
                          {formatLabel(order.status)}
                        </span>
                      </div>

                      <label className="block">
                        <span className="mb-2 block text-sm font-semibold text-zinc-300">New status</span>
                        <select
                          value={status}
                          onChange={(event) => setStatus(event.target.value as OrderStatus)}
                          className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        >
                          {statusOptions.map((option) => (
                            <option key={option} value={option}>
                              {formatLabel(option)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        disabled={isSaving || status === order.status}
                        onClick={updateStatus}
                        className="h-11 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
                      >
                        {isSaving ? "Updating..." : "Update order status"}
                      </button>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Payment details</h2>
                      <p className="mt-1 text-sm text-zinc-400">Payment status, method, and totals.</p>
                    </div>
                    <div className="space-y-4 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-zinc-300">Payment status</span>
                        <span className={`inline-flex h-10 items-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(paymentStyles, order.paymentStatus)}`}>
                          {formatLabel(order.paymentStatus)}
                        </span>
                      </div>
                      <Detail label="Payment Method" value={formatLabel(order.paymentMethod)} />
                      <Detail label="Subtotal" value={formatMoney(order.subtotal)} />
                      <Detail label="Delivery Fee" value={formatMoney(order.deliveryFee)} />
                      <Detail label="Discount" value={formatMoney(order.discount)} />
                      <div className="border-t border-zinc-800 pt-4">
                        <Detail label="Grand Total" value={formatMoney(order.totalAmount)} highlight />
                      </div>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-red-500/30 bg-red-950/20 shadow-2xl">
                    <div className="border-b border-red-500/20 px-5 py-5">
                      <h2 className="font-admin-heading text-xl font-semibold text-red-300">Danger zone</h2>
                      <p className="mt-1 text-sm leading-6 text-red-200/60">Deleting this order is permanent and cannot be undone.</p>
                    </div>
                    <div className="p-5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={deleteOrder}
                        className="h-11 w-full rounded-xl border border-red-500/50 bg-red-500/10 px-5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isDeleting ? "Deleting..." : "Delete order"}
                      </button>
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

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 truncate text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Detail({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-sm font-semibold text-zinc-500">{label}</p>
      <p className={`mt-1 break-words text-sm font-medium ${highlight ? "font-admin-mono text-emerald-300" : "text-white"}`}>{value}</p>
    </div>
  );
}
