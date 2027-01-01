"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building2 } from "lucide-react";
import type { OnboardingStatus, PlanUsage, ProductAnalytics } from "../analytics/types";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { PageHead, primaryButton } from "../components/listParts";
import type { ContactMessagesSummary } from "../contact/types";
import { writeDate } from "../lib/local";
import type { ReturnRequestListResponse } from "../returns/types";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { statusName, statusTone } from "../orders/steps";
import type { OrderListResponse, OrderSummaryResponse } from "../orders/types";
import { OnboardingCard } from "./OnboardingCard";
import { ListRow, Nothing, Panel } from "./Panel";
import { SalesPanel } from "./SalesPanel";

type Task = { count: number; text: string; hint: string; href: string };

const countOf = (count: number, one: string, many: string) => (count === 1 ? one : many);

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Dashboard />
      </AdminLayout>
    </AuthGuard>
  );
}

function Dashboard() {
  const user = getStoredUser();
  // The platform owner has no store of their own, so there is nothing to show before they open one.
  if (user?.role === "platform_admin") return <NoStore />;
  return <StoreDashboard name={user?.name.trim().split(/\s+/)[0] ?? ""} tier={user?.staffTier ?? "owner"} />;
}

function StoreDashboard({ name, tier }: { name: string; tier: string }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  // Staff who only pack orders and answer messages may not see sales; the API refuses them.
  const seesSales = tier !== "staff";
  const canEdit = tier === "owner" || tier === "manager";
  const orders = useData<OrderSummaryResponse>("/api/orders/summary", 60);
  const latest = useData<OrderListResponse>("/api/orders?page=1&limit=5", 60);
  const messages = useData<{ summary: ContactMessagesSummary }>("/api/contact/messages?page=1&limit=1", 60);
  const returns = useData<ReturnRequestListResponse>("/api/returns?page=1&limit=1", 60);
  const reviews = useData<{ summary: { pending: number } }>(seesSales ? "/api/reviews?page=1&limit=1" : null);
  const left = useData<{ folders: { open: number } }>(seesSales ? "/api/left-bags" : null, 300);
  const kind = useData<{ folders: { open: number } }>(seesSales ? "/api/day-messages" : null, 300);
  const products = useData<ProductAnalytics>(seesSales ? "/api/analytics/products?lowStockThreshold=5" : null);
  const setup = useData<OnboardingStatus>(seesSales ? "/api/analytics/onboarding" : null);
  const plan = useData<PlanUsage>(tier === "owner" ? "/api/settings/plan-usage" : null);
  const [isHiding, setIsHiding] = useState(false);

  const hideSetup = async () => {
    setIsHiding(true);
    try {
      await apiFetch("/api/settings/onboarding/dismiss", { method: "POST" });
      await setup.mutate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to hide this list"));
    } finally {
      setIsHiding(false);
    }
  };

  const setupList = setup.data && (!setup.data.dismissed || setup.data.requiredLeft > 0) ? setup.data : null;
  // Before the first order, the setup list is the work of the day. After it, orders come first.
  const isSelling = Boolean(setupList?.steps.some((step) => step.id === "first-order" && step.done));
  const summary = orders.data;
  const pending = summary?.pendingOrders ?? 0;
  const confirmed = summary?.confirmedOrders ?? 0;
  const processing = summary?.processingOrders ?? 0;
  const unpaid = summary?.deliveredUnpaidOrders ?? 0;
  const toAnswer = messages.data?.summary.open ?? 0;
  const toDecide = returns.data?.folders.open ?? 0;
  const waiting = reviews.data?.summary.pending ?? 0;
  const leftBags = left.data?.folders.open ?? 0;
  const toWrite = kind.data?.folders.open ?? 0;
  const soldOut = products.data?.outOfStockProducts ?? 0;
  const toCheck = summary?.paymentsToCheck ?? 0;
  const tasks: Task[] = [
    { count: toCheck, text: countOf(toCheck, "payment to look for", "payments to look for"), hint: "Customers say the money is sent. Look in your account.", href: "/orders?payment=says_paid" },
    { count: pending, text: countOf(pending, "new order to confirm", "new orders to confirm"), hint: "Call or message the customer, then confirm.", href: "/orders?status=pending" },
    { count: confirmed, text: countOf(confirmed, "order to pack", "orders to pack"), hint: "Confirmed and waiting for you.", href: "/orders?status=confirmed" },
    { count: processing, text: countOf(processing, "order to send", "orders to send"), hint: say("Give it to the courier."), href: "/orders?status=processing" },
    { count: unpaid, text: countOf(unpaid, "delivered order not marked as paid", "delivered orders not marked as paid"), hint: `Did you receive ${formatMoney(summary?.deliveredUnpaidValue)}?`, href: "/orders?status=delivered&payment=outstanding" },
    { count: toAnswer, text: countOf(toAnswer, "message to answer", "messages to answer"), hint: "Customers wait for your answer.", href: "/contact" },
    { count: toDecide, text: countOf(toDecide, "return to answer", "returns to answer"), hint: "Somebody wants to send something back.", href: "/returns" },
    { count: leftBags, text: countOf(leftBags, "bag left at the checkout", "bags left at the checkout"), hint: "They were nearly there. Write to them.", href: "/left-bags" },
    { count: toWrite, text: countOf(toWrite, "message of the day", "messages of the day"), hint: "Ask how it is, or say thank you. They are ready.", href: "/day-messages" },
    { count: waiting, text: countOf(waiting, "review to check", "reviews to check"), hint: "Show it in your store or hide it.", href: "/reviews?status=pending" },
    { count: soldOut, text: countOf(soldOut, "product is sold out", "products are sold out"), hint: "Add stock, so customers can buy again.", href: "/inventory?show=out" }
  ].filter((task) => task.count > 0);

  const lowStock = products.data?.lowStockList ?? [];
  const bestSellers = products.data?.topSellingProducts ?? [];
  const day = (value: string) => writeDate(value, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHead title={`Hello${name ? `, ${name}` : ""}`} action={canEdit ? <Link href="/products/new" className={primaryButton}>Add a product</Link> : null}>This is what is happening in your store.</PageHead>

      {setupList && !isSelling ? <OnboardingCard status={setupList} onDismiss={() => void hideSetup()} dismissing={isHiding} /> : null}

      <div className={`grid items-start gap-6 ${seesSales ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}>
        <div className="min-w-0 space-y-6">
          <Panel title="To do now" error={orders.error} onRetry={() => void orders.mutate()} isLoading={!summary}>
            {tasks.length ? (
              <ul className="divide-y divide-zinc-800">
                {tasks.map((task) => (
                  <li key={task.href}>
                    <Link href={task.href} className="group flex min-h-16 items-center gap-4 px-4 py-3 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:px-5">
                      <span className="grid h-11 min-w-11 shrink-0 place-items-center rounded-xl bg-amber-500/15 px-2 text-lg font-semibold text-amber-300">{task.count}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-6 text-strong">{task.text}</span>
                        <span className="block text-sm leading-6 text-zinc-400">{task.hint}</span>
                      </span>
                      <ArrowRight aria-hidden className="h-5 w-5 shrink-0 text-zinc-500 transition group-hover:text-strong" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Nothing>Nothing is waiting for you. Well done!</Nothing>}
          </Panel>
          {setupList && isSelling && setupList.steps.some((step) => !step.done) ? <OnboardingCard status={setupList} onDismiss={() => void hideSetup()} dismissing={isHiding} isFolded /> : null}
        </div>
        {seesSales ? <SalesPanel link={["More numbers", "/analytics"]} /> : null}
      </div>

      <div className={`grid items-start gap-6 ${seesSales ? "lg:grid-cols-2 xl:grid-cols-3" : ""}`}>
        <Panel title="Latest orders" link={["All orders", "/orders"]} error={latest.error} onRetry={() => void latest.mutate()} isLoading={!latest.data} className={seesSales ? "lg:col-span-2 xl:col-span-1" : ""}>
          {latest.data?.orders.length ? (
            <ul className="divide-y divide-zinc-800">
              {latest.data.orders.map((order) => {
                const pieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return <ListRow key={order._id} href={`/orders/${order._id}`} title={order.customerName || order.customerEmail || "Customer"} text={`${pieces} ${countOf(pieces, "item", "items")} · ${day(order.createdAt)}`} end={<>{formatMoney(order.totalAmount)}<span className={`mt-0.5 block text-sm leading-6 ${statusTone[order.status]}`}>{statusName[order.status]}</span></>} />;
              })}
            </ul>
          ) : <Nothing>No orders yet. New ones show here by themselves.</Nothing>}
        </Panel>
        {seesSales ? (
          <>
            <Panel title="Best sellers" error={products.error} onRetry={() => void products.mutate()} isLoading={!products.data}>
              {bestSellers.length ? <ul className="divide-y divide-zinc-800">{bestSellers.map((product) => <ListRow key={product.product} image={product.image} title={product.name} text={`${product.totalSold} sold`} end={formatMoney(product.revenue)} />)}</ul> : <Nothing>Your most sold products will stand here.</Nothing>}
            </Panel>
            <Panel title="Almost sold out" link={["Stock", "/inventory?show=low"]} error={products.error} onRetry={() => void products.mutate()} isLoading={!products.data}>
              {lowStock.length ? (
                <ul className="divide-y divide-zinc-800">
                  {lowStock.slice(0, 5).map((product) => <ListRow key={product._id} href={`/products/${product._id}`} image={product.images[0] ?? ""} title={product.name} text={product.daysOfCover === null ? "Not sold in the last 30 days" : product.daysOfCover < 1 ? "May sell out today" : `Enough for about ${product.daysOfCover} ${countOf(product.daysOfCover, "day", "days")}`} end={<span className="text-amber-300">{product.stock} left</span>} />)}
                </ul>
              ) : <Nothing>No product is running out.</Nothing>}
            </Panel>
          </>
        ) : null}
      </div>

      {plan.data ? <PlanLine plan={plan.data} /> : null}
    </div>
  );
}

function PlanLine({ plan }: { plan: PlanUsage }) {
  const parts: Array<[name: string, usage: PlanUsage["products"]]> = [["products", plan.products], ["staff accounts", plan.staffAccounts]];
  const isFull = parts.some(([, { used, limit }]) => limit !== null && used >= limit);
  return (
    <p className={`text-sm leading-6 ${isFull ? "rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-100" : "text-zinc-400"}`}>
      Your plan: <span className="font-semibold capitalize">{plan.plan}</span>. You use {parts.map(([name, { used, limit }]) => (limit === null ? `${used} ${name} (no limit)` : `${used} of ${limit} ${name}`)).join(" and ")}.
      {isFull ? " Your plan is full, so you cannot add more." : ""}
    </p>
  );
}

function NoStore() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6">
      <Building2 aria-hidden className="h-10 w-10 text-emerald-400" />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-strong">No store is open</h1>
      <p className="mt-3 max-w-md text-base leading-7 text-zinc-400">The dashboard shows one store at a time. Open a store in the platform console and choose “View as Admin”.</p>
      <Link href="/platform/stores" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">Open the platform console</Link>
    </div>
  );
}
