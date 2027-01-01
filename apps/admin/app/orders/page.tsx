"use client";

import { say } from "@shoppilot/shared";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs, TickAll } from "../components/listParts";
import { getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { OrderRow } from "./OrderRow";
import { OrdersBar } from "./OrdersBar";
import type { Order, OrderListResponse, OrderStatus, OrderSummaryResponse } from "./types";

type View = "all" | OrderStatus | "money";
const nothing: Record<View, string> = {
  all: "No orders yet. New ones come here by themselves.",
  pending: "No new orders are waiting. Well done!",
  confirmed: "Nothing to pack now.",
  processing: "Nothing to send now.",
  get shipped() { return say("No parcel is on its way."); },
  money: "All delivered orders are paid. Well done!",
  delivered: "No order has arrived yet.",
  get cancelled() { return say("No order was cancelled."); }
};
const payments = [["", "Paid or not"], ["outstanding", "Not paid yet"], ["says_paid", "Says it is paid"], ["paid", "Paid"], ["failed", "Payment failed"], ["refunded", "Money given back"]] as const;

type Asked = { status: string; payment: string; search: string; page: number };
// The filters live in the address, so a refresh, the Back button and links from the dashboard keep them.
const readAddress = (): Asked => {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const known = (name: string, values: string[]) => values.find((value) => value === params.get(name)) ?? "";
  return {
    status: known("status", Object.keys(nothing).filter((view) => view !== "all" && view !== "money")),
    payment: known("payment", payments.map(([value]) => value)),
    search: (params.get("search") ?? "").slice(0, 120),
    page: Math.max(1, Math.floor(Number(params.get("page"))) || 1)
  };
};

export default function OrdersPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Orders />
      </AdminLayout>
    </AuthGuard>
  );
}

function Orders() {
  const { formatMoney } = useMoney();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const may = { move: tier !== "viewer", money: tier === "owner" || tier === "manager" };
  const [asked, setAsked] = useState(readAddress);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const { status, payment, search, page } = asked;

  const query = new URLSearchParams({ ...(status ? { status } : {}), ...(payment ? { payment } : {}), ...(search ? { search } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();
  // Once a minute, so a new order is here without a refresh.
  const { data, error, isLoading, mutate } = useData<OrderListResponse>(`/api/orders?limit=20${query ? `&${query}` : ""}`, 60);
  const summary = useData<OrderSummaryResponse>("/api/orders/summary", 60);
  const counts = summary.data;

  useEffect(() => {
    const address = query ? `/orders?${query}` : "/orders";
    window.history.replaceState(null, "", address);
    // "All orders" on the page of one order returns to this same view.
    window.sessionStorage.setItem("orders-view", address);
  }, [query]);

  const show = (next: Partial<Asked>) => {
    setAsked((now) => ({ ...now, page: 1, ...next }));
    setChosen(new Set());
  };
  // The last order of a page can leave the list, for example once it is marked as paid.
  const lastPage = Math.max(data?.pagination.totalPages ?? 1, 1);
  useEffect(() => {
    if (!isLoading && page > lastPage) show({ page: lastPage });
  }, [isLoading, lastPage, page]);

  const reload = () => {
    setChosen(new Set());
    void mutate();
    void summary.mutate();
  };
  const write = (order: Order) => {
    void mutate((current) => (current ? { ...current, orders: current.orders.map((each) => (each._id === order._id ? order : each)) } : current), { revalidate: false });
    void summary.mutate();
  };

  const view: View = status === "delivered" && payment === "outstanding" ? "money" : (status as OrderStatus) || "all";
  const orders = data?.orders ?? [];
  const picked = orders.filter(({ _id }) => chosen.has(_id));
  const toPack = (counts?.confirmedOrders ?? 0) + (counts?.processingOrders ?? 0);

  return (
    <ListPage>
      <PageHead title="Orders" action={(
        <div className="flex flex-col gap-3 sm:flex-row">
          {toPack ? <Link href="/orders/print" className={`${status === "confirmed" || status === "processing" ? "inline-flex" : "hidden sm:inline-flex"} min-h-12 items-center justify-center rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900`}>Print packing slips ({toPack})</Link> : null}
          {may.move ? <Link href="/orders/new" className={primaryButton}><Plus aria-hidden="true" className="h-5 w-5" /> New order</Link> : null}
        </div>
      )}>
        {counts?.outstandingOrders ? <>You can still collect <strong className="font-semibold text-strong">{formatMoney(counts.outstandingValue)}</strong> from {counts.outstandingOrders} {counts.outstandingOrders === 1 ? "order" : "orders"}.</> : "The button on each order is what comes next."}
      </PageHead>

      <div className="space-y-3">
        <Tabs<View>
          label="Which orders"
          value={view}
          onChange={(next) => show({ status: next === "all" ? "" : next === "money" ? "delivered" : next, payment: next === "money" ? "outstanding" : "" })}
          tabs={[["all", "All", counts?.totalOrders], ["pending", "New", counts?.pendingOrders], ["confirmed", "To pack", counts?.confirmedOrders], ["processing", "To send", counts?.processingOrders], ["shipped", "On its way", counts?.shippedOrders], ["money", "Money to check", counts?.deliveredUnpaidOrders], ["delivered", "Delivered", counts?.deliveredOrders], ["cancelled", say("Cancelled"), counts?.cancelledOrders]]}
        />
        <div className="flex gap-2 sm:gap-3">
          <SearchBox label="Find an order" placeholder="Name, phone, email or order number" start={search} onSearch={(next) => show({ search: next })} />
          <select aria-label="Payment" value={payment} onChange={(event) => show({ payment: event.target.value })} className="h-12 w-32 shrink-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:w-52">
            {payments.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>

      <ListState error={error} problem="Your orders could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!orders.length} empty={search ? `Nothing found for “${search}”.` : payment && view !== "money" ? "No order here with this payment." : nothing[view]}>
        <div className={listFrame}>
          {may.move ? <div className="px-4 text-sm text-zinc-400 sm:px-5"><TickAll count={orders.length} chosen={picked.length} onChange={(all) => setChosen(new Set(all ? orders.map(({ _id }) => _id) : []))} /></div> : null}
          <ul className="divide-y divide-zinc-800">
            {orders.map((order) => (
              <OrderRow
                key={order._id}
                order={order}
                may={may}
                isChosen={chosen.has(order._id)}
                onChoose={(isChosen) => setChosen((now) => new Set(isChosen ? [...now, order._id] : [...now].filter((id) => id !== order._id)))}
                onSaved={write}
                onSeen={() => void mutate()}
              />
            ))}
          </ul>
        </div>
      </ListState>

      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={(next) => show({ page: next })} /> : null}
      {picked.length ? <OrdersBar key={picked.map(({ _id }) => _id).join()} chosen={picked} may={may} onDone={reload} onClear={() => setChosen(new Set())} /> : null}
    </ListPage>
  );
}
