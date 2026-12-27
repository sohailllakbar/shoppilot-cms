"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { whatsappLink } from "@shoppilot/shared";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { useAdminToast } from "../../components/AdminToast";
import { apiFetch } from "../../lib/api";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { Input } from "../../components/simpleForm";
import type { InvoiceDetailResponse } from "../../invoices/types";
import type { PaymentTransaction } from "../../payments/types";
import type { Order, OrderDetailResponse, OrderStatus } from "../types";
import { orderWhatsappMessage } from "../whatsappMessage";
import { ask } from "../../components/AskWindow";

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
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const badgeClass = (styles: Record<string, string>, value: string) => styles[value] ?? fallbackBadgeStyle;
const emptyTracking = { courier: "", number: "", url: "" };
const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;

export default function OrderDetailPage() {
  const { formatMoney } = useMoney();
  const toast = useAdminToast();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params.id;
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [tracking, setTracking] = useState(emptyTracking);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // The list as it was left, with its filters.
  const [ordersView, setOrdersView] = useState("/orders");
  const [paymentReference, setPaymentReference] = useState("");
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [isOpeningInvoice, setIsOpeningInvoice] = useState(false);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);

  const syncOrder = (loadedOrder: Order | null) => {
    setOrder(loadedOrder);
    setStatus(loadedOrder?.status ?? "pending");
    setTracking({ ...emptyTracking, ...loadedOrder?.tracking });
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

  useEffect(() => {
    const saved = window.sessionStorage.getItem("orders-view");
    if (saved && /^\/orders(\?|$)/.test(saved)) setOrdersView(saved);
  }, []);

  // The payment records behind this order. The page works without them, so a failure stays quiet.
  useEffect(() => {
    let isCurrent = true;
    apiFetch<{ payments: PaymentTransaction[] }>(`/api/payments/order/${orderId}`)
      .then((response) => {
        if (isCurrent) setPayments(response.data?.payments ?? []);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [orderId, order?.paymentStatus]);

  const savePayment = async (action: "mark-paid" | "undo-payment") => {
    if (action === "undo-payment" && !(await ask({ title: "Set this order back to unpaid?", text: "Do this only when the payment was recorded by mistake. For money you gave back, record a refund instead.", yes: "Set to unpaid" }))) return;

    setIsSavingPayment(true);
    try {
      const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}/${action}`, {
        method: "PATCH",
        body: JSON.stringify(action === "mark-paid" ? { paymentReference: paymentReference.trim() } : {})
      });
      // Keep a status the user has picked but not saved yet.
      if (response.data?.order) setOrder(response.data.order);
      setPaymentReference("");
      toast.success(action === "mark-paid" ? "Payment recorded." : "Order set back to unpaid.");
    } catch (paymentError) {
      toast.error(paymentError instanceof Error ? paymentError.message : "Unable to save the payment");
    } finally {
      setIsSavingPayment(false);
    }
  };

  /** Opens the order's invoice, and makes it first when there is none yet. */
  const openInvoice = async () => {
    setIsOpeningInvoice(true);
    try {
      const response = await apiFetch<InvoiceDetailResponse>(`/api/invoices/order/${orderId}`, { method: "POST" });
      router.push(`/invoices/print?id=${response.data?.invoice._id}`);
    } catch (invoiceError) {
      toast.error(invoiceError instanceof Error ? invoiceError.message : "Unable to open the invoice");
      setIsOpeningInvoice(false);
    }
  };

  const needsTracking = status === "shipped" || status === "delivered";
  const trackingChanged = needsTracking && (["courier", "number", "url"] as const).some((key) => tracking[key].trim() !== (order?.tracking?.[key] ?? ""));

  const updateStatus = async () => {
    if (status === "cancelled" && !(await ask({ title: "Cancel this order?", text: `Its items go back into stock${order?.couponCode ? ", its coupon can be used again" : ""} and the customer is told by email.`, yes: "Cancel order", no: "Keep order", danger: true }))) return;

    setIsSaving(true);
    setError("");

    try {
      const response = await apiFetch<OrderDetailResponse>(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...(trackingChanged ? { tracking } : {}) })
      });
      syncOrder(response.data?.order ?? null);
      toast.success("Order status updated successfully.");
    } catch (saveError) {
      const saveMessage = saveError instanceof Error ? saveError.message : "Unable to update order status";
      toast.error(saveMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteOrder = async () => {
    if (!(await ask({ title: "Delete this order?", text: "It is gone from your lists and reports, and you cannot undo this. If it has not shipped yet, its items go back into stock. To keep a record, cancel it instead.", yes: "Delete", danger: true }))) return;

    setIsDeleting(true);
    setError("");

    try {
      await apiFetch(`/api/orders/${orderId}`, { method: "DELETE" });
      toast.success("Order deleted successfully.");
      router.replace("/orders");
    } catch (deleteError) {
      const deleteMessage = deleteError instanceof Error ? deleteError.message : "Unable to delete order";
      toast.error(deleteMessage);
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
                <Link href={ordersView} className="text-sm font-semibold text-zinc-500 transition hover:text-emerald-400">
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
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={`/orders/print?id=${order._id}`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Print packing slip</Link>
                  <button type="button" disabled={isOpeningInvoice} onClick={() => void openInvoice()} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:cursor-wait disabled:text-zinc-500">{isOpeningInvoice ? "Opening..." : "Print invoice"}</button>
                  <span className={`inline-flex h-11 w-fit items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(statusStyles, order.status)}`}>
                    {formatLabel(order.status)}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">
              Loading order details...
            </div>
          ) : order ? (
            <>
              <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <InfoCard label="Total Amount" value={formatMoney(order.totalAmount)} />
                <InfoCard label="Total Items" value={String(order.items.length)} />
                <InfoCard label="Payment Status" value={formatLabel(order.paymentStatus)} />
                <InfoCard label="Order Date" value={formatDateTime(order.createdAt)} />
              </section>

              <section className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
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
                            <th className="hidden px-5 py-4 text-right font-semibold sm:table-cell">Price</th>
                            <th className="hidden px-5 py-4 text-center font-semibold sm:table-cell">Qty</th>
                            <th className="px-5 py-4 text-right font-semibold">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {order.items.map((item, index) => (
                            <tr key={`${item.product}-${index}`} className="transition hover:bg-zinc-900/70">
                              <td className="px-5 py-4 sm:min-w-[260px]">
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
                                    <p className="font-admin-mono mt-1 text-sm text-zinc-300 sm:hidden">{item.quantity} × {formatMoney(item.price)}</p>
                                    {item.selectedOptions?.length ? (
                                      <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Chosen options">
                                        {item.selectedOptions.map((option) => (
                                          <li key={option.optionId} className="rounded-lg border border-zinc-600 bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
                                            <span className="capitalize">{option.optionLabel.replace(/^(select|choose)\s+/i, "")}</span>: <strong className="font-bold text-white">{option.valueLabel}</strong>
                                          </li>
                                        ))}
                                      </ul>
                                    ) : null}
                                    {item.sku ? <p className="font-admin-mono mt-1.5 truncate text-xs text-zinc-400">SKU {item.sku}</p> : null}
                                  </div>
                                </div>
                              </td>
                              <td className="hidden px-5 py-4 text-right font-admin-mono font-medium text-zinc-300 sm:table-cell">{formatMoney(item.price)}</td>
                              <td className="hidden px-5 py-4 text-center font-admin-mono font-semibold text-emerald-300 sm:table-cell">{item.quantity}</td>
                              <td className="whitespace-nowrap py-4 pr-5 text-right align-top font-admin-mono font-semibold text-white sm:pl-5 sm:align-middle">{formatMoney(item.total)}</td>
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
                      {order.isGuest ? <Detail label="Account" value="Ordered as a guest" /> : null}
                      <Detail label="Phone Number" value={order.customerPhone} />
                      <Detail label="Shipping Address" value={order.shippingAddress} />
                      {order.deliveryNote ? <Detail label="Note for the courier" value={order.deliveryNote} /> : null}
                    </div>
                    <WhatsappMessage order={order} />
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

                      {needsTracking ? (
                        <div className="space-y-4">
                          <Input label="Courier" placeholder="TCS" value={tracking.courier} onChange={(courier) => setTracking({ ...tracking, courier })} />
                          <Input label="Tracking number" value={tracking.number} onChange={(number) => setTracking({ ...tracking, number })} />
                          <Input label="Tracking link" placeholder="https://" value={tracking.url} onChange={(url) => setTracking({ ...tracking, url })} hint="Optional. The customer sees these in their email and on the order tracking page." />
                        </div>
                      ) : null}

                      <button
                        type="button"
                        disabled={isSaving || (status === order.status && !trackingChanged)}
                        onClick={updateStatus}
                        className="h-11 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
                      >
                        {isSaving ? "Updating..." : status === order.status && trackingChanged ? "Save tracking" : "Update order status"}
                      </button>
                      <p className="text-sm leading-6 text-zinc-400">
                        Customers get an email when an order is confirmed, shipped, delivered or cancelled, once email sending is set up. Cancelling puts the items back into stock.
                      </p>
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
                      <Detail label={order.couponCode ? `Discount (coupon ${order.couponCode})` : "Discount"} value={formatMoney(order.discount)} />
                      {order.taxLines?.map((line, index) => <Detail key={index} label={line.included ? `Includes ${line.label}` : line.label} value={formatMoney(line.amount)} />)}
                      <div className="border-t border-zinc-800 pt-4">
                        <Detail label="Grand Total" value={formatMoney(order.totalAmount)} highlight />
                      </div>
                      {order.refundedAmount ? <Detail label="Given back to the customer" value={formatMoney(order.refundedAmount)} /> : null}
                      <PaymentActions
                        order={order}
                        payments={payments}
                        reference={paymentReference}
                        isSaving={isSavingPayment}
                        onReferenceChange={setPaymentReference}
                        onSave={savePayment}
                      />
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

function WhatsappMessage({ order }: { order: Order }) {
  const { formatMoney } = useMoney();
  const settings = useStoreSettings();
  if (!settings) return null;

  const message = orderWhatsappMessage(order, { storeName: settings.storeName || "our store", orderNumber: orderNumber(order), formatMoney });
  const href = whatsappLink(order.customerPhone, { currency: settings.currency, text: message });

  return (
    <div className="border-t border-zinc-800 p-5 sm:p-6">
      <h3 className="text-sm font-semibold text-zinc-300">Message for the customer</h3>
      {href ? (
        <>
          <p className="mt-3 whitespace-pre-line break-words rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-6 text-zinc-300">{message}</p>
          <a href={href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-emerald-500/50 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:w-auto">
            Open in WhatsApp
          </a>
          <p className="mt-2 text-sm leading-6 text-zinc-400">You can change the message there. Nothing is sent until you press send.</p>
        </>
      ) : (
        <p className="mt-2 text-sm leading-6 text-zinc-400">This phone number does not work with WhatsApp. It may be missing a digit or the country code.</p>
      )}
    </div>
  );
}

function PaymentActions({
  order,
  payments,
  reference,
  isSaving,
  onReferenceChange,
  onSave
}: {
  order: Order;
  payments: PaymentTransaction[];
  reference: string;
  isSaving: boolean;
  onReferenceChange: (value: string) => void;
  onSave: (action: "mark-paid" | "undo-payment") => void;
}) {
  const { formatMoney } = useMoney();
  const received = payments.find((payment) => payment.paymentStatus !== "cancelled" && payment.paymentStatus !== "failed");
  const recordLink = received ? (
    <Link href={`/payments/${received._id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200">
      Open payment {received.transactionNumber}
    </Link>
  ) : null;

  if (order.paymentStatus === "paid") {
    const canUndo = payments.some((payment) => payment.paymentStatus === "paid" && payment.metadata?.source === "order_page" && !payment.refundedAmount);
    return (
      <div className="flex flex-wrap items-center gap-x-5 border-t border-zinc-800 pt-3">
        {recordLink}
        {canUndo ? (
          <button type="button" disabled={isSaving} onClick={() => onSave("undo-payment")} className="min-h-11 text-sm font-semibold text-zinc-400 underline underline-offset-4 hover:text-white disabled:opacity-60">
            {isSaving ? "Saving..." : "Recorded by mistake?"}
          </button>
        ) : null}
      </div>
    );
  }

  if (order.status === "cancelled" || order.paymentStatus === "refunded") return recordLink;

  const isCash = order.paymentMethod === "cash_on_delivery";
  return (
    <form
      className="space-y-3 border-t border-zinc-800 pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave("mark-paid");
      }}
    >
      {order.status === "delivered" ? (
        <div className="text-sm font-semibold leading-6 text-amber-300">{isCash ? "This order was delivered. Have you received the cash?" : "This order was delivered but is not paid yet."}</div>
      ) : null}
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-zinc-300">{isCash ? "Courier or receipt number (optional)" : "Payment reference (optional)"}</span>
        <input
          value={reference}
          maxLength={120}
          onChange={(event) => onReferenceChange(event.target.value)}
          className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 sm:text-sm"
        />
      </label>
      <button type="submit" disabled={isSaving} className="min-h-11 w-full rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-6 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60">
        {isSaving ? "Saving..." : `Mark ${formatMoney(order.totalAmount)} as received`}
      </button>
    </form>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-2 break-words text-lg font-semibold tracking-tight text-white first-letter:uppercase sm:mt-4 sm:text-2xl">{value}</p>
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
