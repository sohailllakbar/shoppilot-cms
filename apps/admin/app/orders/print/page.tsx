"use client";

import { formatDate, say } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import type { Order, OrderDetailResponse, OrderListResponse } from "../types";
import { moneyDue } from "./moneyDue";

const mostSlips = 100;
const readyStatuses = ["confirmed", "processing"];
const orderNumber = (order: Order) => `ORD-${order._id.slice(-6).toUpperCase()}`;
const dayOf = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : formatDate(date, { dateStyle: "medium" });
};

/** One order with ?id=, those that were ticked with ?ids=, otherwise every order that is ready to pack. */
const loadOrders = async (ids: string[]) => {
  if (ids.length) {
    const chosen = await Promise.all(ids.slice(0, mostSlips).map((id) => apiFetch<OrderDetailResponse>(`/api/orders/${encodeURIComponent(id)}`)));
    return { orders: chosen.flatMap(({ data }) => data?.order ?? []), left: Math.max(ids.length - mostSlips, 0) };
  }
  const answers = await Promise.all(readyStatuses.map((status) => apiFetch<OrderListResponse>(`/api/orders?page=1&limit=${mostSlips}&status=${status}`)));
  const orders = answers.flatMap((answer) => answer.data?.orders ?? []);
  const total = answers.reduce((sum, answer) => sum + (answer.data?.pagination.total ?? 0), 0);
  // The oldest order has waited longest, so it is packed first.
  return { orders: orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt)), left: total - orders.length };
};

function PackingSlips() {
  const store = useStoreSettings();
  const { formatMoney } = useMoney();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    setOrderId(id);
    loadOrders(id ? [id] : (params.get("ids") ?? "").split(",").filter(Boolean))
      .then((result) => {
        setOrders(result.orders);
        setLeft(result.left);
      })
      .catch((cause) => setError(getApiErrorMessage(cause, "We could not load the orders. Please try again.")));
  }, []);

  return (
    <main className="own-colours min-h-screen bg-white text-black">
      <div className="border-b border-zinc-300 bg-zinc-100 print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-4">
          <Link href={orderId ? `/orders/${orderId}` : "/orders"} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-700 hover:text-black">← Back</Link>
          <h1 className="min-w-0 flex-1 text-lg font-semibold">Packing slips{orders?.length ? ` (${orders.length})` : ""}</h1>
          <button type="button" disabled={!store || !orders?.length} onClick={() => window.print()} className="min-h-11 rounded-xl bg-black px-6 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:bg-zinc-400">Print</button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pb-10 print:max-w-none print:p-0">
        {error ? <p role="alert" className="py-10 text-base font-semibold text-red-700">{error}</p> : null}
        {!error && (!orders || !store) ? <p role="status" className="py-10 text-base">Loading orders...</p> : null}
        {left > 0 ? <p className="pt-6 text-base print:hidden">These are {orders?.length} of your orders. {left} more are waiting: press Sent for these, then open this page again.</p> : null}
        {store && orders && !orders.length ? <p className="py-10 text-base leading-7">No orders are ready to pack. Orders come here once you press Confirm.</p> : null}

        {store && orders?.map((order) => {
          const due = moneyDue(order);
          const pieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
          return (
            <article key={order._id} className="break-inside-avoid border-b-2 border-dashed border-zinc-400 py-6 text-sm leading-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="break-words text-base font-bold">{store.storeName}</p>
                  {[store.storePhone, store.storeAddress].filter(Boolean).map((line) => <p key={line} className="break-words">{line}</p>)}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-base font-bold">{orderNumber(order)}</p>
                  <p>{dayOf(order.createdAt)}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-4">
                <div className="min-w-0 border border-black p-3">
                  <p className="text-xs font-semibold uppercase">Deliver to</p>
                  <p className="break-words text-lg font-bold leading-7">{order.customerName}</p>
                  <p className="break-words text-lg font-bold leading-7">{order.customerPhone}</p>
                  <p className="whitespace-pre-wrap break-words text-base">{order.shippingAddress}</p>
                  {order.deliveryNote ? <p className="mt-2 whitespace-pre-wrap break-words border-t border-zinc-300 pt-2 font-semibold">Note: {order.deliveryNote}</p> : null}
                </div>
                <div className={`flex w-32 flex-col justify-center border p-3 text-center sm:w-44 print:w-44 ${due.warning ? "border-4 border-black" : "border-black"}`}>
                  <p className={due.collect === null ? "text-base font-bold" : "text-xs font-semibold uppercase"}>{due.text}</p>
                  {due.collect === null ? null : <p className="break-words text-xl font-bold">{formatMoney(due.collect)}</p>}
                </div>
              </div>

              <table className="mt-4 w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-black">
                    <th className="w-12 py-1 font-semibold">Qty</th>
                    <th className="py-1 font-semibold">Item</th>
                    <th className="w-24 py-1 text-right font-semibold">SKU</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, index) => (
                    <tr key={`${item.product}-${index}`} className="border-b border-zinc-300 align-top">
                      <td className="py-1.5 text-base font-bold">{item.quantity}</td>
                      <td className="break-words py-1.5 pr-2">
                        <span className="font-semibold">{item.name}</span>
                        {item.selectedOptions?.length ? <span className="block">{item.selectedOptions.map((option) => `${option.optionLabel}: ${option.valueLabel}`).join(", ")}</span> : null}
                      </td>
                      <td className="break-all py-1.5 text-right">{item.sku}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 font-semibold">{pieces} {pieces === 1 ? "piece" : "pieces"} {say("in this parcel")}</p>
              {order.gift ? (
                <div className="mt-4">
                  <p className="border-4 border-black p-3 text-base font-bold">GIFT: {order.gift.isWrapped ? "wrap it, and " : ""}{say("put no prices in the parcel.")}</p>
                  {order.gift.message ? (
                    <>
                      <p className="mt-4 text-xs">The card. Cut it out, or copy the words by hand.</p>
                      <p className="mx-auto mt-1 flex min-h-48 max-w-md items-center justify-center whitespace-pre-line break-words border border-dashed border-zinc-500 p-8 text-center font-serif text-xl leading-8">{order.gift.message}</p>
                    </>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </main>
  );
}

export default function PackingSlipsPage() {
  return (
    <AuthGuard>
      <PackingSlips />
    </AuthGuard>
  );
}
