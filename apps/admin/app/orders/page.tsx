"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import type { Order, OrderListResponse, OrderStatus, OrderSummaryResponse } from "./types";
import { ask } from "../components/AskWindow";

const statusOptions: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const paymentOptions = [
  { value: "outstanding", label: "Not paid yet" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Payment failed" },
  { value: "refunded", label: "Refunded" },
];

// The filters live in the address, so a refresh, the Back button and links from the dashboard keep them.
const readFilters = () => {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const status = params.get("status") ?? "";
  const payment = params.get("payment") ?? "";
  return {
    search: params.get("search") ?? "",
    status: (statusOptions as string[]).includes(status) ? status : "",
    payment: paymentOptions.some((option) => option.value === payment) ? payment : "",
    page: Math.max(1, Math.floor(Number(params.get("page"))) || 1),
  };
};

const canMarkReceived = (order: Order) =>
  order.status === "delivered" && (order.paymentStatus === "unpaid" || order.paymentStatus === "failed");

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

const formatLabel = (value: string) => value.replaceAll("_", " ").toUpperCase();
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

export default function OrdersPage() {
  const { formatMoney } = useMoney();
  const toast = useAdminToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState(() => readFilters().search);
  const [status, setStatus] = useState(() => readFilters().status);
  const [payment, setPayment] = useState(() => readFilters().payment);
  const [page, setPage] = useState(() => readFilters().page);
  const [savingId, setSavingId] = useState("");
  const latestRequest = useRef(0);
  const listRef = useRef<HTMLElement>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [summary, setSummary] = useState<OrderSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (payment) params.set("payment", payment);
    return params.toString();
  }, [page, search, status, payment]);

  const loadOrders = async () => {
    // Only the newest request may fill the list; a slow older one must not overwrite it.
    const request = ++latestRequest.current;
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<OrderListResponse>(`/api/orders?${query}`);
      if (request !== latestRequest.current) return;
      const lastPage = response.data?.pagination.totalPages || 1;
      // The last order of a page can leave the list, for example once it is marked as paid.
      if (page > lastPage) return setPage(lastPage);
      setOrders(response.data?.orders ?? []);
      setTotalPages(lastPage);
      setTotalOrders(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      if (request !== latestRequest.current) return;
      const loadMessage = loadError instanceof Error ? loadError.message : "Unable to load orders";
      setError(loadMessage);
      toast.error(loadMessage);
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  };

  const loadOrderSummary = async () => {
    try {
      const response = await apiFetch<OrderSummaryResponse>("/api/orders/summary");
      setSummary(response.data ?? null);
    } catch {
      setSummary(null);
    }
  };

  useEffect(() => {
    void loadOrders();

    const params = new URLSearchParams(query);
    params.delete("limit");
    if (page === 1) params.delete("page");
    const address = params.size ? `/orders?${params.toString()}` : "/orders";
    window.history.replaceState(null, "", address);
    // "Back to orders" on an order returns to this same view.
    window.sessionStorage.setItem("orders-view", address);
  }, [query]);

  const showOrders = (nextStatus: string, nextPayment: string) => {
    setSearch("");
    setStatus(nextStatus);
    setPayment(nextPayment);
    setPage(1);
    listRef.current?.scrollIntoView({ block: "start" });
  };

  const markReceived = async (order: Order) => {
    if (!(await ask({ title: `Have you received ${formatMoney(order.totalAmount)}?`, text: `From ${order.customerName}, for ${orderNumber(order)}. The order is then marked as paid. You can undo this on the order page.`, yes: "Yes, I have the money", no: "Not yet" }))) return;

    setSavingId(order._id);
    try {
      await apiFetch(`/api/orders/${order._id}/mark-paid`, { method: "PATCH", body: JSON.stringify({}) });
      toast.success(`${orderNumber(order)} is marked as paid.`);
      await Promise.all([loadOrders(), loadOrderSummary()]);
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Unable to save the payment");
    } finally {
      setSavingId("");
    }
  };

  useEffect(() => {
    void loadOrderSummary();
  }, []);

  // Paid for or agreed with the customer, and not sent yet.
  const readyToPack = (summary?.confirmedOrders ?? 0) + (summary?.processingOrders ?? 0);
  const openOrders = (summary?.pendingOrders ?? 0) + (summary?.confirmedOrders ?? 0) + (summary?.processingOrders ?? 0) + (summary?.shippedOrders ?? 0);
  const deliveredRevenue = summary?.deliveredRevenue ?? orders.filter((order) => order.status === "delivered").reduce((sum, order) => sum + order.totalAmount, 0);
  const openOrderValue = summary?.openOrderValue ?? orders.filter((order) => order.status !== "cancelled" && order.status !== "delivered").reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] p-5 shadow-2xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                Sales
              </p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Order Management
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Track customer orders, update fulfillment status, and monitor revenue.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900/80 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-fit"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total Orders" value={String(summary?.totalOrders ?? totalOrders)} helper={`${openOrders} open`} />
            <SummaryCard label="Delivered Revenue" value={formatMoney(deliveredRevenue)} helper="Completed orders only" />
            <SummaryCard label="Open Order Value" value={formatMoney(openOrderValue)} helper="Pending to shipped" />
            <SummaryCard label="Money to Collect" value={formatMoney(summary?.outstandingValue ?? 0)} helper={`${summary?.outstandingOrders ?? 0} orders not paid yet`} onClick={() => showOrders("", "outstanding")} />
          </section>

          {summary?.deliveredUnpaidOrders ? (
            <section className="flex flex-col gap-4 rounded-3xl border border-amber-500/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-base leading-7 text-amber-100">
                <strong className="font-semibold">
                  {summary.deliveredUnpaidOrders === 1 ? "1 delivered order is" : `${summary.deliveredUnpaidOrders} delivered orders are`} not marked as paid.
                </strong>{" "}
                Check if you have received {formatMoney(summary.deliveredUnpaidValue)}.
              </div>
              <button type="button" onClick={() => showOrders("delivered", "outstanding")} className="min-h-11 shrink-0 rounded-xl border border-amber-400/50 px-5 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/10">
                Show {summary.deliveredUnpaidOrders === 1 ? "this order" : "these orders"}
              </button>
            </section>
          ) : null}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
            <StatusSummary label="Pending" value={summary?.pendingOrders ?? 0} tone="amber" />
            <StatusSummary label="Confirmed" value={summary?.confirmedOrders ?? 0} tone="sky" />
            <StatusSummary label="Processing" value={summary?.processingOrders ?? 0} tone="blue" />
            <StatusSummary label="Shipped" value={summary?.shippedOrders ?? 0} tone="violet" />
            <StatusSummary label="Delivered" value={summary?.deliveredOrders ?? 0} tone="emerald" />
            <StatusSummary label="Cancelled" value={summary?.cancelledOrders ?? 0} tone="red" />
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}

          {/* ==================== BEAUTIFUL ORDERS TABLE ==================== */}
          <section ref={listRef} className="scroll-mt-24 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                  All Orders
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Complete order fulfillment and tracking
                </p>
              </div>
              {readyToPack ? (
                <Link href="/orders/print" className="inline-flex min-h-11 w-fit shrink-0 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
                  Print packing slips ({readyToPack})
                </Link>
              ) : null}
            </div>

            {/* Filters */}
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_200px_200px]">
              <input
                aria-label="Search orders"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by customer name, email, phone or order number..."
                className="h-11 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 sm:col-span-2 sm:text-sm lg:col-span-1 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
              <select
                aria-label="Order status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All Statuses</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {formatLabel(option)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Payment"
                value={payment}
                onChange={(e) => {
                  setPayment(e.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="">All payments</option>
                {paymentOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.08em] 2xl:tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-3 py-4 2xl:px-5 text-left font-semibold text-zinc-200">
                      Order
                    </th>
                    <th className="border-r border-zinc-700 px-3 py-4 2xl:px-5 text-left font-semibold text-zinc-200">
                      Customer
                    </th>
                    <th className="border-r border-zinc-700 px-3 py-4 2xl:px-5 text-center font-semibold text-zinc-200">
                      Status
                    </th>
                    <th className="border-r border-zinc-700 px-3 py-4 2xl:px-5 text-center font-semibold text-zinc-200">
                      Payment
                    </th>
                    <th className="hidden border-r border-zinc-700 px-3 py-4 text-center font-semibold text-zinc-200 2xl:table-cell 2xl:px-5">
                      Items
                    </th>
                    <th className="border-r border-zinc-700 px-3 py-4 2xl:px-5 text-center font-semibold text-zinc-200">
                      Total
                    </th>
                    <th className="px-3 py-4 2xl:px-5 text-center font-semibold text-zinc-200">Action</th>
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
                      <tr
                        key={order._id}
                        className="group transition-all duration-200 hover:bg-zinc-900/70"
                      >
                        <td className="border-r border-zinc-800 px-3 py-4 2xl:px-5 2xl:py-5">
                          <p className="whitespace-nowrap font-semibold text-white">{orderNumber(order)}</p>
                          <p className="mt-1 whitespace-nowrap text-xs text-zinc-500">
                            {formatDate(order.createdAt)}
                          </p>
                        </td>
                        <td className="border-r border-zinc-800 px-3 py-4 2xl:px-5 2xl:py-5">
                          <p
                            className="max-w-[190px] truncate 2xl:max-w-[240px] font-semibold text-white"
                            title={order.customerName}
                          >
                            {order.customerName}
                          </p>
                          <p
                            className="mt-1 max-w-[190px] truncate 2xl:max-w-[240px] text-xs text-zinc-500"
                            title={order.customerEmail}
                          >
                            {order.customerEmail}
                          </p>
                        </td>
                        <td className="border-r border-zinc-800 px-3 py-4 2xl:px-5 2xl:py-5 text-center">
                          <span
                            className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${statusStyles[order.status] || ""}`}
                          >
                            {formatLabel(order.status)}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-3 py-4 2xl:px-5 2xl:py-5 text-center">
                          <span
                            className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${paymentStyles[order.paymentStatus] || ""}`}
                          >
                            {formatLabel(order.paymentStatus)}
                          </span>
                          <p className="text-xs text-zinc-500 mt-1 capitalize">
                            {formatLabel(order.paymentMethod)}
                          </p>
                        </td>
                        <td className="hidden border-r border-zinc-800 px-3 py-4 text-center font-semibold text-emerald-400 2xl:table-cell 2xl:px-5 2xl:py-5">
                          {order.items.length}
                        </td>
                        <td className="border-r border-zinc-800 px-3 py-4 2xl:px-5 2xl:py-5 whitespace-nowrap text-right font-semibold text-white">
                          {formatMoney(order.totalAmount)}
                        </td>
                        <td className="space-y-2 px-3 py-4 2xl:px-5 2xl:py-5 text-center">
                          {canMarkReceived(order) ? <ReceivedButton isSaving={savingId === order._id} disabled={Boolean(savingId)} onClick={() => markReceived(order)} /> : null}
                          <Link
                            href={`/orders/${order._id}`}
                            className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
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

            <div className="divide-y divide-zinc-800 xl:hidden">
              {isLoading ? (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">
                  Loading orders...
                </div>
              ) : orders.length > 0 ? (
                orders.map((order) => (
                  <article key={order._id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-admin-heading text-base font-semibold text-white">
                          {orderNumber(order)}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">{formatDate(order.createdAt)}</p>
                      </div>
                      <p className="font-admin-mono text-lg font-semibold text-emerald-300">
                        {formatMoney(order.totalAmount)}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1.5 text-[11px] font-semibold capitalize ${statusStyles[order.status] || ""}`}
                      >
                        {formatLabel(order.status)}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-3 py-1.5 text-[11px] font-semibold capitalize ${paymentStyles[order.paymentStatus] || ""}`}
                      >
                        {formatLabel(order.paymentStatus)}
                      </span>
                    </div>

                    <dl className="mt-4 grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                          Customer
                        </dt>
                        <dd
                          className="mt-1 truncate font-semibold text-zinc-200"
                          title={order.customerName}
                        >
                          {order.customerName}
                        </dd>
                        <dd
                          className="mt-1 truncate text-xs text-zinc-500"
                          title={order.customerEmail}
                        >
                          {order.customerEmail}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                          Items / payment
                        </dt>
                        <dd className="mt-1 text-zinc-300">{order.items.length} {order.items.length === 1 ? "item" : "items"}</dd>
                        <dd className="mt-1 text-xs capitalize text-zinc-500">
                          {formatLabel(order.paymentMethod)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 grid grid-flow-col auto-cols-fr gap-3">
                      <Link
                        href={`/orders/${order._id}`}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-zinc-500 hover:bg-zinc-800"
                      >
                        View order
                      </Link>
                      {canMarkReceived(order) ? <ReceivedButton isSaving={savingId === order._id} disabled={Boolean(savingId)} onClick={() => markReceived(order)} /> : null}
                    </div>
                  </article>
                ))
              ) : (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">
                  No orders found
                </div>
              )}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {orders.length} of {totalOrders} orders
              </p>
              <div className="grid grid-cols-2 gap-3 sm:flex">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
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

/* ==================== DARK THEME COMPONENTS ==================== */

function ReceivedButton({ isSaving, disabled, onClick }: { isSaving: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-60"
    >
      {isSaving ? "Saving..." : "Money received"}
    </button>
  );
}

function SummaryCard({ label, value, helper, onClick }: { label: string; value: string; helper?: string; onClick?: () => void }) {
  return (
    <article className="relative rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition focus-within:border-emerald-500 hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 text-3xl font-semibold tracking-tight text-white">
        {value}
      </p>
      {helper ? <p className="mt-3 text-sm leading-5 text-zinc-500">{helper}</p> : null}
      {onClick ? (
        <button type="button" onClick={onClick} className="mt-2 min-h-11 text-sm font-semibold text-emerald-300 underline underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-3xl hover:text-emerald-200">
          Show these orders
        </button>
      ) : null}
    </article>
  );
}

function StatusSummary({ label, value, tone }: { label: string; value: number; tone: "amber" | "sky" | "blue" | "violet" | "emerald" | "red" }) {
  const toneClass = {
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    sky: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    blue: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    violet: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    red: "border-red-500/30 bg-red-500/10 text-red-300"
  }[tone];

  return (
    <article className={`rounded-2xl border px-4 py-3 ${toneClass}`}>
      <p className="text-xs font-bold uppercase tracking-[0.14em]">{label}</p>
      <p className="font-admin-mono mt-2 text-2xl font-semibold">{value}</p>
    </article>
  );
}
