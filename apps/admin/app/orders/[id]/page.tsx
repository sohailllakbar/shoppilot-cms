"use client";

import { personalTextId } from "@shoppilot/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead } from "../../components/listParts";
import { RowButton } from "../../components/simpleForm";
import { SmallPhoto } from "../../components/SmallPhoto";
import { Panel } from "../../dashboard/Panel";
import type { InvoiceDetailResponse } from "../../invoices/types";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { refreshData, useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { cameFrom, orderNumber, when } from "../steps";
import type { Order, OrderDetailResponse } from "../types";
import { OrderCustomer } from "./OrderCustomer";
import { OrderEarnings } from "./OrderEarnings";
import { OrderPayment } from "./OrderPayment";
import { OrderSteps } from "./OrderSteps";
import { SaysPaid } from "./SaysPaid";

export default function OrderPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <OrderDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const may = { move: tier !== "viewer", money: tier === "owner" || tier === "manager" };
  const { data, error, mutate } = useData<OrderDetailResponse>(`/api/orders/${id}`);
  // The list as it was left, with its filters.
  const [listAddress, setListAddress] = useState("/orders");
  const [isOpeningInvoice, setIsOpeningInvoice] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // While another order loads, the last one must not be shown under its address.
  const order = data?.order?._id === id ? data.order : null;

  useEffect(() => {
    const saved = window.sessionStorage.getItem("orders-view");
    if (saved && /^\/orders(\?|$)/.test(saved)) setListAddress(saved);
  }, []);

  const keep = (next: Order) => {
    void mutate({ order: next }, { revalidate: false });
    void refreshData("/api/orders/summary");
  };

  /** Opens the invoice, and makes it first when there is none yet. */
  const openInvoice = async () => {
    setIsOpeningInvoice(true);
    try {
      const { data: answer } = await apiFetch<InvoiceDetailResponse>(`/api/invoices/order/${id}`, { method: "POST" });
      router.push(`/invoices/print?id=${answer?.invoice._id}`);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The invoice could not open. Please try again."));
      setIsOpeningInvoice(false);
    }
  };

  const remove = async () => {
    if (!(await ask({ title: "Delete this order?", text: "It is gone from your lists and reports, and you cannot undo this. If it has not shipped yet, its items go back into stock. To keep a record, cancel it instead.", yes: "Delete", danger: true }))) return;
    setIsDeleting(true);
    try {
      await apiFetch(`/api/orders/${id}`, { method: "DELETE" });
      toast.success("The order was deleted.");
      router.replace("/orders");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The order could not be deleted. Please try again."));
      setIsDeleting(false);
    }
  };

  const pieces = order?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <ListPage>
      <PageHead
        title={order ? orderNumber(order) : "Order"}
        back={["All orders", listAddress]}
        action={order ? (
          <div className="flex flex-wrap gap-2">
            {order.source === "counter" ? null : <Link href={`/orders/print?id=${order._id}`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Packing slip</Link>}
            <RowButton disabled={isOpeningInvoice} onClick={() => void openInvoice()}>{isOpeningInvoice ? "Opening…" : "Invoice"}</RowButton>
          </div>
        ) : undefined}
      >
        {order ? [when(order.createdAt), order.customerName === cameFrom(order, true) ? "" : order.customerName, formatMoney(order.totalAmount), cameFrom(order)].filter(Boolean).join(" · ") : null}
      </PageHead>

      <ListState error={error} problem="This order could not load. Please try again." onRetry={() => void mutate()} isLoading={!order} isEmpty={false} empty={null}>
        {order ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <SaysPaid order={order} mayMoney={may.money} onSaved={keep} />
              <OrderSteps key={order._id} order={order} may={may} onSaved={keep} />
              <Panel title={`${pieces} ${pieces === 1 ? "piece" : "pieces"}${order.status === "pending" || order.status === "confirmed" ? " to pack" : ""}`}>
                <ul className="divide-y divide-zinc-800">
                  {order.items.map((item, index) => (
                    <li key={`${item.product}-${index}`} className="flex gap-3 p-4 sm:p-5">
                      <SmallPhoto src={item.image} className="h-20 w-16 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold leading-6 text-strong">{item.name}</p>
                        {item.selectedOptions?.length ? (
                          <ul aria-label="Chosen" className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.selectedOptions.map((option) => (
                              <li key={option.optionId} className={`rounded-lg border px-2 py-1 text-sm ${option.optionId === personalTextId ? "border-amber-500/40 bg-amber-500/10 text-amber-100" : "border-zinc-700 bg-zinc-900 text-zinc-300"}`}>
                                <span className="capitalize">{option.optionLabel.replace(/^(select|choose)\s+/i, "")}</span>: <strong className="break-words font-semibold text-strong">{option.valueLabel}</strong>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {item.sku ? <p className="mt-1.5 break-all text-xs leading-5 text-zinc-500">{item.sku}</p> : null}
                      </div>
                      <div className="shrink-0 text-right text-sm leading-6 text-zinc-400">
                        <p className={`text-base font-semibold ${item.quantity > 1 ? "text-amber-300" : "text-strong"}`}>{item.quantity} ×</p>
                        <p>{formatMoney(item.price)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              <OrderCustomer order={order} />
              <OrderPayment order={order} mayMoney={may.money} onSaved={keep} />
              {tier === "staff" ? null : <OrderEarnings key={`earnings ${order._id}`} id={order._id} version={`${order.status} ${order.paymentStatus} ${order.updatedAt}`} may={may.money} />}
              {may.money ? <RowButton danger disabled={isDeleting} onClick={() => void remove()}>{isDeleting ? "Deleting…" : "Delete this order"}</RowButton> : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}
