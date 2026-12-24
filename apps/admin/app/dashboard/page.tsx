"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ElementType } from "react";
import useSWR from "swr";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X
} from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import {
  analyticsRangeOptions,
  type AnalyticsKpis,
  type AnalyticsRangeKey,
  type AnalyticsTrend,
  type CustomerOverview,
  type DashboardOverview,
  type MetricWithDelta,
  type OnboardingStatus,
  type OrderAnalytics,
  type PlanUsage,
  type ProductAnalytics,
  type RecentActivity
} from "../analytics/types";
import { apiFetch } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { TrendChart } from "./TrendChart";

type Overview = DashboardOverview["overview"];

const toSafeNumber = (value?: number | null) => (Number.isFinite(value ?? 0) ? value ?? 0 : 0);

// Falls back to PKR only if the store's own settings can't be loaded — every
// real call site passes the store's configured currencySymbol (see the
// settings SWR resource below) instead of assuming one.
const defaultCurrencySymbol = "PKR";

const formatMoney = (value: number | null | undefined, currencySymbol: string) => {
  const amount = toSafeNumber(value);
  const formatter = new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: amount >= 1000 ? 1 : 0,
    notation: amount >= 1000 ? "compact" : "standard"
  });
  return `${currencySymbol} ${formatter.format(amount)}`;
};

const formatNumber = (value?: number | null) => new Intl.NumberFormat("en-PK").format(toSafeNumber(value));

const formatCompactNumber = (value?: number | null) => {
  const number = toSafeNumber(value);
  return new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: number >= 1000 ? 1 : 0,
    notation: number >= 1000 ? "compact" : "standard"
  }).format(number);
};

const percent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
const formatDateTime = (value: unknown) => {
  if (typeof value !== "string") return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const readText = (record: Record<string, unknown>, key: string) => {
  const value = record[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
};
const readNumber = (record: Record<string, unknown>, key: string) => {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};
const readArrayLength = (record: Record<string, unknown>, key: string) => {
  const value = record[key];
  return Array.isArray(value) ? value.length : 0;
};
const statusLabel = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const defaultOverview: Overview = {
  totalProducts: 0,
  activeProducts: 0,
  lowStockProducts: 0,
  totalCategories: 0,
  totalOrders: 0,
  pendingOrders: 0,
  deliveredOrders: 0,
  cancelledOrders: 0,
  totalRevenue: 0,
  todayRevenue: 0,
  monthlyRevenue: 0,
  refundedRevenue: 0,
  totalCustomers: 0,
  totalReviews: 0,
  pendingReviews: 0,
  activeCoupons: 0
};

const quickActions = [
  { label: "Add product", href: "/products#create-product", icon: Package, description: "Create a new storefront item" },
  { label: "Review orders", href: "/orders", icon: ShoppingCart, description: "Process customer purchases" },
  { label: "Moderate reviews", href: "/reviews", icon: Star, description: "Approve customer feedback" },
  { label: "Edit homepage", href: "/website-builder/pages/home/sections/hero", icon: Award, description: "Polish the storefront entry" }
];

type StoreSettingsResponse = {
  settings: {
    currency: string;
    currencySymbol: string;
  };
};

// A human phrase per range, shown under each KPI delta instead of raw ISO
// dates — matches how the range itself reads ("Last 7 days" implies "vs the
// 7 days before that"), so the comparison never needs the merchant to do
// date math in their head.
const comparisonLabelByRange: Record<AnalyticsRangeKey, string> = {
  today: "vs yesterday",
  yesterday: "vs day before",
  last_7_days: "vs previous 7 days",
  last_30_days: "vs previous 30 days",
  month_to_date: "vs same days last month",
  last_month: "vs month before"
};

/**
 * One SWR resource per analytics endpoint, each independently cached,
 * deduped, and retryable — replacing a single page-wide Promise.allSettled +
 * isLoading flag. A failure in one (say, recent-activity) no longer blanks
 * every section: each panel below owns its own loading/error/retry state,
 * and a manual Refresh only revalidates in the background (SWR keeps
 * rendering the last-known-good data while that happens, no skeleton flash).
 */
/**
 * `path: null` skips the fetch entirely (SWR's standard conditional-fetch
 * pattern) rather than firing a request the caller already knows will 403 —
 * used for a platform_admin with no store context, where every store-scoped
 * endpoint is permission-denied by design (see the isPlatformAdmin branch
 * below). Hooks still run unconditionally on every render either way; only
 * the network call is skipped.
 */
function useAnalytics<TWire>(path: string | null) {
  return useSWR<TWire>(
    path,
    path
      ? async () => {
          const response = await apiFetch<TWire>(path);
          return response.data as TWire;
        }
      : null,
    { dedupingInterval: 10_000 }
  );
}

export default function DashboardPage() {
  const user = getStoredUser();
  // A platform_admin has no storeId of their own — every store-scoped
  // endpoint below fail-closes with 403 for them (by design: tenant scoping
  // is fail-closed). Rather than fire ten requests that are all guaranteed
  // to fail and render eight separate "Insufficient permissions" boxes, skip
  // the fetches entirely and show one clear redirect to the platform console.
  const isPlatformAdmin = user?.role === "platform_admin";
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [range, setRange] = useState<AnalyticsRangeKey>("last_7_days");

  const overviewSWR = useAnalytics<DashboardOverview>(isPlatformAdmin ? null : "/api/analytics/overview");
  const ordersSWR = useAnalytics<OrderAnalytics>(isPlatformAdmin ? null : "/api/analytics/orders");
  const productsSWR = useAnalytics<ProductAnalytics>(isPlatformAdmin ? null : "/api/analytics/products?lowStockThreshold=5");
  const activitySWR = useAnalytics<RecentActivity>(isPlatformAdmin ? null : "/api/analytics/recent-activity?limit=5");
  const settingsSWR = useAnalytics<StoreSettingsResponse>(isPlatformAdmin ? null : "/api/settings");
  const kpisSWR = useAnalytics<AnalyticsKpis>(isPlatformAdmin ? null : `/api/analytics/kpis?range=${range}`);
  const trendSWR = useAnalytics<AnalyticsTrend>(isPlatformAdmin ? null : `/api/analytics/trend?range=${range}`);
  const planUsageSWR = useAnalytics<PlanUsage>(isPlatformAdmin ? null : "/api/settings/plan-usage");
  const customersSWR = useAnalytics<CustomerOverview>(isPlatformAdmin ? null : "/api/analytics/customers");
  const onboardingSWR = useAnalytics<OnboardingStatus>(isPlatformAdmin ? null : "/api/analytics/onboarding");

  const overview = overviewSWR.data?.overview ?? defaultOverview;
  const orders = ordersSWR.data ?? null;
  const products = productsSWR.data ?? null;
  const activity = activitySWR.data ?? null;
  const currencySymbol = settingsSWR.data?.settings.currencySymbol || defaultCurrencySymbol;
  const comparisonLabel = comparisonLabelByRange[range];

  const refreshAll = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([
      overviewSWR.mutate(),
      ordersSWR.mutate(),
      productsSWR.mutate(),
      activitySWR.mutate(),
      settingsSWR.mutate(),
      kpisSWR.mutate(),
      trendSWR.mutate(),
      planUsageSWR.mutate(),
      customersSWR.mutate(),
      onboardingSWR.mutate()
    ]);
    setIsRefreshing(false);
  };

  const [isDismissingOnboarding, setIsDismissingOnboarding] = useState(false);
  const dismissOnboarding = async () => {
    setIsDismissingOnboarding(true);
    try {
      await apiFetch("/api/settings/onboarding/dismiss", { method: "POST" });
      await onboardingSWR.mutate();
    } finally {
      setIsDismissingOnboarding(false);
    }
  };

  const unpaidPayments = orders?.outstanding ?? 0;
  const processingOrders = orders?.processing ?? 0;
  const recentOrders = (activity?.recentOrders ?? []) as Array<Record<string, unknown>>;
  const topProducts = products?.topSellingProducts ?? [];
  const lowStockProducts = products?.lowStockList ?? [];

  const actionItems = useMemo(() => {
    const items = [
      {
        label: "Pending orders",
        value: overview.pendingOrders,
        detail: overview.pendingOrders > 0 ? "Waiting for review or confirmation" : "No pending orders",
        href: "/orders?status=pending",
        tone: overview.pendingOrders > 0 ? "amber" : "emerald",
        icon: Clock,
        loading: overviewSWR.isLoading
      },
      {
        label: "Processing orders",
        value: processingOrders,
        detail: processingOrders > 0 ? "Move orders toward shipping" : "No processing backlog",
        href: "/orders?status=processing",
        tone: processingOrders > 0 ? "sky" : "emerald",
        icon: ShoppingCart,
        loading: ordersSWR.isLoading
      },
      {
        label: "Orders to collect money for",
        value: unpaidPayments,
        detail:
          unpaidPayments > 0 ? "Not paid yet" : "Nothing left to collect",
        href: "/orders?payment=outstanding",
        tone: unpaidPayments > 0 ? "amber" : "emerald",
        icon: CreditCard,
        loading: ordersSWR.isLoading
      },
      {
        label: "Low stock products",
        value: overview.lowStockProducts,
        detail: overview.lowStockProducts > 0 ? "Restock before sales are lost" : "Inventory risk is low",
        href: "/inventory",
        tone: overview.lowStockProducts > 0 ? "amber" : "emerald",
        icon: AlertTriangle,
        loading: overviewSWR.isLoading
      }
    ];

    // Ranked, not fixed order: unresolved items (amber/sky) surface above
    // healthy (emerald) ones, and within each group the biggest backlog
    // comes first — so whichever thing actually needs attention today is
    // never buried behind a "0 pending" card just because of array order.
    // This isn't weighted by revenue-at-risk (the payload here doesn't carry
    // per-item order values) — see the Phase C audit note on this being a
    // deliberate, honest simplification rather than a fabricated ranking.
    return [...items].sort((left, right) => {
      const leftHealthy = left.tone === "emerald" ? 1 : 0;
      const rightHealthy = right.tone === "emerald" ? 1 : 0;
      if (leftHealthy !== rightHealthy) return leftHealthy - rightHealthy;
      return right.value - left.value;
    });
  }, [overview.lowStockProducts, overview.pendingOrders, overviewSWR.isLoading, ordersSWR.isLoading, processingOrders, unpaidPayments]);

  const healthItems = useMemo(
    () => [
      {
        label: "Order queue",
        value: overview.pendingOrders,
        total: overview.totalOrders,
        detail: `${formatNumber(overview.pendingOrders)} pending`,
        href: "/orders",
        tone: overview.pendingOrders > 0 ? "amber" : "emerald",
        icon: ShoppingCart,
        loading: overviewSWR.isLoading
      },
      {
        label: "Low stock",
        value: overview.lowStockProducts,
        total: Math.max(overview.totalProducts, 1),
        detail: `${formatNumber(overview.lowStockProducts)} products need attention`,
        href: "/inventory",
        tone: overview.lowStockProducts > 0 ? "amber" : "emerald",
        icon: AlertTriangle,
        loading: overviewSWR.isLoading
      },
      {
        label: "Review moderation",
        value: overview.pendingReviews,
        total: Math.max(overview.totalReviews, 1),
        detail: `${formatNumber(overview.pendingReviews)} pending reviews`,
        href: "/reviews",
        tone: overview.pendingReviews > 0 ? "amber" : "emerald",
        icon: Star,
        loading: overviewSWR.isLoading
      }
    ],
    [overview, overviewSWR.isLoading]
  );

  if (isPlatformAdmin) {
    return (
      <AuthGuard>
        <AdminLayout>
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-500/20 bg-emerald-500/10">
              <Building2 className="h-7 w-7 text-emerald-400" />
            </div>
            <h1 className="font-admin-heading mt-6 text-3xl font-semibold tracking-tight text-white">No store selected</h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-zinc-400">
              This dashboard shows one store&apos;s data at a time. As a platform admin you manage every store from the platform
              console — open a store there, then impersonate it to see its dashboard.
            </p>
            <Link
              href="/platform/stores"
              className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Open platform console
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </AdminLayout>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="absolute inset-0 bg-[radial-gradient(#22c55e10_1px,transparent_1px)] [background-size:48px_48px]" />
            <div className="relative flex flex-col gap-6 p-5 sm:p-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                  ShopPilot Control Center
                </p>
                <h1 className="font-admin-heading mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl xl:text-5xl">
                  Welcome back, {user?.name ?? "Admin"}
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Complete overview of your store performance, operations, and next best admin tasks.
                </p>
              </div>

              <div className="grid gap-3 sm:flex sm:flex-wrap xl:justify-end">
                <Link
                  href="/analytics"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                >
                  View Analytics
                  <TrendingUp className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => void refreshAll()}
                  disabled={isRefreshing}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>
          </section>

          {overviewSWR.error ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">
              <span>{errorMessage(overviewSWR.error, "Unable to load dashboard overview")}</span>
              <RetryButton onClick={() => void overviewSWR.mutate()} tone="red" />
            </div>
          ) : null}

          {onboardingSWR.data && (!onboardingSWR.data.dismissed || onboardingSWR.data.requiredLeft > 0) ? (
            <OnboardingCard status={onboardingSWR.data} onDismiss={() => void dismissOnboarding()} dismissing={isDismissingOnboarding} />
          ) : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900 px-5 py-5">
              <div>
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Performance</p>
                <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">Sales trend</h2>
              </div>
              <RangePicker value={range} onChange={setRange} />
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-4 p-5">
              <KpiCard
                label="Revenue"
                metric={kpisSWR.data?.metrics.revenue}
                format={(value) => formatMoney(value, currencySymbol)}
                comparisonLabel={comparisonLabel}
                icon={TrendingUp}
                loading={kpisSWR.isLoading}
                error={kpisSWR.error}
              />
              <KpiCard
                label="Orders"
                metric={kpisSWR.data?.metrics.orders}
                format={(value) => formatCompactNumber(value)}
                comparisonLabel={comparisonLabel}
                icon={ShoppingCart}
                loading={kpisSWR.isLoading}
                error={kpisSWR.error}
              />
              <KpiCard
                label="New Customers"
                metric={kpisSWR.data?.metrics.newCustomers}
                format={(value) => formatCompactNumber(value)}
                comparisonLabel={comparisonLabel}
                icon={Users}
                loading={kpisSWR.isLoading}
                error={kpisSWR.error}
              />
              <KpiCard
                label="Average Order Value"
                metric={kpisSWR.data?.metrics.averageOrderValue}
                format={(value) => formatMoney(value, currencySymbol)}
                comparisonLabel={comparisonLabel}
                icon={BarChart3}
                loading={kpisSWR.isLoading}
                error={kpisSWR.error}
              />
            </div>

            <div className="border-t border-zinc-800 p-5">
              {trendSWR.error ? (
                <SectionError message={errorMessage(trendSWR.error, "Couldn't load the sales trend")} onRetry={() => void trendSWR.mutate()} />
              ) : (
                <TrendChart points={trendSWR.data?.points ?? []} granularity={trendSWR.data?.granularity ?? "day"} currencySymbol={currencySymbol} loading={trendSWR.isLoading} />
              )}
            </div>
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-4">
            <MetricCard
              label="Total Revenue"
              value={formatMoney(overview.totalRevenue, currencySymbol)}
              helper={overview.refundedRevenue > 0 ? `All-time · net of ${formatMoney(overview.refundedRevenue, currencySymbol)} refunded` : "All-time delivered"}
              icon={Award}
              loading={overviewSWR.isLoading}
            />
            <MetricCard label="Total Orders" value={formatCompactNumber(overview.totalOrders)} helper={`${formatNumber(overview.deliveredOrders)} delivered`} href="/orders" loading={overviewSWR.isLoading} />
            <MetricCard label="Customers" value={formatNumber(overview.totalCustomers)} helper="Registered accounts" icon={Users} loading={overviewSWR.isLoading} />
            <MetricCard label="Products" value={formatCompactNumber(overview.totalProducts)} helper={`${formatNumber(overview.activeProducts)} active`} href="/products" loading={overviewSWR.isLoading} />
            <MetricCard label="Categories" value={formatCompactNumber(overview.totalCategories)} helper="Product categories" href="/categories" loading={overviewSWR.isLoading} />
            <MetricCard label="Active Coupons" value={formatCompactNumber(overview.activeCoupons)} helper="Running promotions" href="/coupons" loading={overviewSWR.isLoading} />
          </section>

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Action Center</p>
                  <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">What needs attention today</h2>
                  <p className="mt-1 text-sm text-zinc-400">Prioritized operating signals so merchants know exactly where to start.</p>
                </div>
                {ordersSWR.error ? <InlineRetryNote message="Order details couldn't refresh" onClick={() => void ordersSWR.mutate()} /> : null}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4 p-5">
              {actionItems.map((item) => (
                <ActionCard key={item.label} {...item} />
              ))}
            </div>
          </section>

          <section className="grid gap-6 2xl:grid-cols-[minmax(0,2fr)_minmax(320px,0.9fr)]">
            <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Operations</p>
                <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">Store Health</h2>
                <p className="mt-1 text-sm text-zinc-400">Areas most likely to need attention today.</p>
              </div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4 p-5">
                {healthItems.map((item) => (
                  <HealthCard key={item.label} {...item} />
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Quick Access</p>
                <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">Quick Actions</h2>
              </div>
              <div className="space-y-3 p-5">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex min-w-0 items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 transition hover:border-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                  >
                    <div className="shrink-0 rounded-xl bg-zinc-800 p-3 transition group-hover:bg-emerald-950">
                      <action.icon className="h-5 w-5 text-zinc-400 group-hover:text-emerald-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{action.label}</p>
                      <p className="mt-1 text-sm leading-5 text-zinc-400">{action.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-emerald-400" />
                  </Link>
                ))}
              </div>
            </div>

            <PlanUsageCard planUsage={planUsageSWR.data} loading={planUsageSWR.isLoading} error={planUsageSWR.error} onRetry={() => void planUsageSWR.mutate()} />
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">
            {/* Visually the icon+title on each card is enough context, but a screen reader landing on
                one of the h3s below needs a preceding heading to know what section it's in — this row
                has no visible h2 by design, so it gets a screen-reader-only one instead of skipping a level. */}
            <h2 className="sr-only">Explore more tools</h2>
            <SetupCard title="Commerce" text="Products, inventory, coupons, and orders are the daily operating core." href="/products" icon={Package} />
            <SetupCard title="Customer CRM" text="Review customers, feedback, and contact history before client demos." href="/customers" icon={Users} />
            <SetupCard title="Website Builder" text="Adjust homepage and product page presentation from CMS controls." href="/website-builder/pages/product-detail" icon={Award} />
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)_minmax(320px,0.9fr)]">
            <InsightPanel
              title="Recent orders"
              eyebrow="Live activity"
              actionHref="/orders"
              actionLabel="Open orders"
              error={activitySWR.error}
              onRetry={() => void activitySWR.mutate()}
            >
              {activitySWR.isLoading ? (
                <InsightSkeleton rows={5} />
              ) : recentOrders.length ? (
                <div className="divide-y divide-zinc-800">
                  {recentOrders.map((order, index) => {
                    const itemCount = readArrayLength(order, "items");
                    return (
                      <Link
                        key={`${readText(order, "_id") || index}`}
                        href="/orders"
                        className="grid gap-3 rounded-xl py-4 transition hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{readText(order, "customerName") || readText(order, "customerEmail") || "Customer order"}</p>
                          <p className="mt-1 truncate text-sm text-zinc-500">
                            {readText(order, "customerEmail") || "No email"} · {itemCount > 0 ? `${itemCount} item${itemCount === 1 ? "" : "s"} · ` : ""}
                            {formatDateTime(order.createdAt)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          <StatusBadge label={statusLabel(readText(order, "status") || "pending")} />
                          <PaymentStatusBadge label={statusLabel(readText(order, "paymentStatus") || "unpaid")} />
                          <span className="font-admin-mono text-sm font-semibold text-white">{formatMoney(readNumber(order, "totalAmount"), currencySymbol)}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No recent orders" text="New purchases will appear here as soon as customers check out." />
              )}
            </InsightPanel>

            <InsightPanel
              title="Top sellers"
              eyebrow="Product momentum"
              actionHref="/analytics"
              actionLabel="View analytics"
              error={productsSWR.error}
              onRetry={() => void productsSWR.mutate()}
            >
              {productsSWR.isLoading ? (
                <InsightSkeleton rows={5} />
              ) : topProducts.length ? (
                <div className="divide-y divide-zinc-800">
                  {topProducts.slice(0, 5).map((product) => {
                    const growth = product.growthPercent;
                    const growthUp = growth !== null && growth > 0;
                    const growthDown = growth !== null && growth < 0;
                    const GrowthIcon = growthUp ? ArrowUpRight : growthDown ? ArrowDownRight : null;

                    return (
                      <div key={product.product} className="flex min-w-0 items-center gap-3 py-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
                          {product.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-5 w-5 text-zinc-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-white">{product.name}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <p className="text-sm text-zinc-500">{formatNumber(product.totalSold)} sold</p>
                            {growth !== null ? (
                              <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${growthUp ? "text-emerald-400" : growthDown ? "text-red-400" : "text-zinc-500"}`}>
                                {GrowthIcon ? <GrowthIcon className="h-3 w-3" /> : null}
                                {growth > 0 ? "+" : ""}
                                {growth}%
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <p className="font-admin-mono text-sm font-semibold text-white">{formatMoney(product.revenue, currencySymbol)}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No top sellers yet" text="Delivered and non-cancelled sales will build a ranked product list." />
              )}
            </InsightPanel>

            <InsightPanel
              title="Inventory watch"
              eyebrow="Stock risk"
              actionHref="/inventory"
              actionLabel="Open inventory"
              error={productsSWR.error}
              onRetry={() => void productsSWR.mutate()}
            >
              {productsSWR.isLoading ? (
                <InsightSkeleton rows={5} />
              ) : lowStockProducts.length ? (
                <div className="divide-y divide-zinc-800">
                  {lowStockProducts.slice(0, 5).map((product) => (
                    <Link
                      key={product._id}
                      href={`/products/${product._id}`}
                      className="flex min-w-0 items-center gap-3 rounded-xl py-4 transition hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:px-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-white">{product.name}</p>
                        <p className="mt-1 truncate text-sm text-zinc-500">
                          {product.slug}
                          {/* daysOfCover is null when there's no recent sales history to estimate velocity from — omit rather than fabricate a number. */}
                          {product.daysOfCover !== null ? ` · ~${formatNumber(product.daysOfCover)}d cover` : ""}
                        </p>
                      </div>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">{formatNumber(product.stock)} left</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState title="No low-stock products" text="Products above the stock threshold are healthy for now." />
              )}
            </InsightPanel>
          </section>

          <CustomerOverviewPanel
            data={customersSWR.data}
            loading={customersSWR.isLoading}
            error={customersSWR.error}
            onRetry={() => void customersSWR.mutate()}
            currencySymbol={currencySymbol}
          />
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function ActionCard({ label, value, detail, href, tone, loading, icon: Icon }: { label: string; value: number; detail: string; href: string; tone: string; loading: boolean; icon: ElementType }) {
  const toneClass =
    tone === "amber"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : tone === "sky"
        ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";

  return (
    <Link
      href={href}
      className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/30 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
          {loading ? <div className="mt-4 h-9 w-20 animate-pulse rounded-xl bg-zinc-800" /> : <p className="font-admin-mono mt-3 text-3xl font-semibold text-white">{formatCompactNumber(value)}</p>}
        </div>
        <div className={`shrink-0 rounded-2xl border p-3 ${toneClass}`}>
          {loading ? <RefreshCw className="h-5 w-5 animate-spin" /> : value > 0 ? <Icon className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
        </div>
      </div>
      <p className="mt-4 text-sm leading-5 text-zinc-400">{detail}</p>
      <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-400">
        Review
        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

function RangePicker({ value, onChange }: { value: AnalyticsRangeKey; onChange: (value: AnalyticsRangeKey) => void }) {
  return (
    <label className="inline-flex items-center gap-2">
      <span className="sr-only">Date range</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as AnalyticsRangeKey)}
        className="h-10 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm font-semibold text-zinc-200 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {analyticsRangeOptions.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function KpiCard({
  label,
  metric,
  format,
  comparisonLabel,
  icon: Icon,
  loading,
  error
}: {
  label: string;
  metric?: MetricWithDelta;
  format: (value: number) => string;
  comparisonLabel: string;
  icon: ElementType;
  loading: boolean;
  error?: unknown;
}) {
  if (error) {
    return (
      <article className="rounded-2xl border border-dashed border-red-900/40 bg-red-950/20 p-5">
        <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
        <p className="mt-3 text-sm font-semibold text-red-300">Couldn&apos;t load</p>
      </article>
    );
  }

  const isLoading = loading || !metric;
  const delta = metric?.deltaPercent ?? null;
  const isUp = delta !== null && delta > 0;
  const isDown = delta !== null && delta < 0;
  const deltaTone = isUp ? "text-emerald-400" : isDown ? "text-red-400" : "text-zinc-500";
  const DeltaIcon = isUp ? ArrowUpRight : isDown ? ArrowDownRight : Sparkles;

  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/30">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
        <div className="shrink-0 rounded-xl bg-zinc-900 p-2 text-zinc-500">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {isLoading ? (
        <div className="mt-3 h-9 w-24 animate-pulse rounded-xl bg-zinc-800" />
      ) : (
        <p className="font-admin-mono mt-3 truncate text-2xl font-semibold text-white">{format(metric.current)}</p>
      )}
      {isLoading ? (
        <div className="mt-3 h-4 w-28 animate-pulse rounded bg-zinc-800" />
      ) : (
        <div className={`mt-3 flex items-center gap-1.5 text-xs font-bold ${deltaTone}`}>
          <DeltaIcon className="h-3.5 w-3.5" />
          <span>{delta === null ? "New" : `${delta > 0 ? "+" : ""}${delta}%`}</span>
          <span className="font-medium text-zinc-500">{comparisonLabel}</span>
        </div>
      )}
    </article>
  );
}

function MetricCard({ label, value, helper, href, icon: Icon, loading }: { label: string; value: string; helper: string; href?: string; icon?: ElementType; loading: boolean }) {
  const content = (
    <article className="group h-full rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-emerald-500/30 sm:p-6">
      <div className="flex min-w-0 items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{label}</p>
          {loading ? (
            <div className="mt-5 h-10 w-32 max-w-full animate-pulse rounded-xl bg-zinc-900" />
          ) : (
            <p className="font-admin-mono mt-4 truncate text-3xl font-semibold tracking-tight text-white">{value}</p>
          )}
        </div>
        {Icon ? (
          <div className="shrink-0 rounded-2xl bg-zinc-900 p-3 transition group-hover:bg-emerald-950/50">
            <Icon className="h-5 w-5 text-zinc-400 group-hover:text-emerald-400" />
          </div>
        ) : null}
      </div>
      <p className="mt-5 text-sm leading-5 text-zinc-400">{helper}</p>
    </article>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

function HealthCard({ label, value, total, detail, href, tone, loading, icon: Icon }: { label: string; value: number; total: number; detail: string; href: string; tone: string; loading: boolean; icon: ElementType }) {
  // `value` is the size of the problem (pending orders, low-stock products,
  // ...), so a bar that fills *with* it reads backwards — a big backlog would
  // render as a mostly-full bar, the same visual language a progress bar
  // normally uses for "almost done." Filling by the resolved share instead
  // (100% - problem share) keeps "full green bar" meaning "healthy" and
  // "mostly empty bar" meaning "needs attention," which matches how a
  // progress bar reads at a glance.
  const resolvedShare = loading ? 100 : 100 - percent(value, total);
  const isWarning = tone === "amber";
  const statusLabel = loading ? "Checking" : isWarning ? "Attention" : "Healthy";

  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="shrink-0 rounded-xl bg-zinc-900 p-3">
          <Icon className="h-5 w-5 text-zinc-400" />
        </div>
        <p className="min-w-0 flex-1 font-semibold text-white">{label}</p>
      </div>
      <span className={`mt-4 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${isWarning ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}>
        {statusLabel}
      </span>
      {loading ? <div className="mt-4 h-10 w-24 animate-pulse rounded-xl bg-zinc-900" /> : <p className="font-admin-mono mt-4 text-3xl font-semibold text-white">{formatCompactNumber(value)}</p>}
      <p className="mt-2 text-sm leading-5 text-zinc-400">{detail}</p>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full rounded-full ${isWarning ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${Math.max(0, Math.min(100, resolvedShare))}%` }} />
      </div>
    </Link>
  );
}

function PlanUsageRow({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  // limit === null means unlimited on this plan — there is no ceiling to
  // measure against, so show the raw count and skip the bar/over-limit math
  // entirely rather than dividing by zero or fabricating a percentage.
  if (limit === null) {
    return (
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-zinc-400">{label}</p>
          <p className="font-admin-mono text-sm font-semibold text-white">{formatNumber(used)} · Unlimited</p>
        </div>
      </div>
    );
  }

  const share = percent(used, limit);
  const isOverLimit = used > limit;
  const isNearLimit = !isOverLimit && share >= 80;
  const barColor = isOverLimit ? "bg-red-500" : isNearLimit ? "bg-amber-400" : "bg-emerald-400";

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-zinc-400">{label}</p>
        <p className={`font-admin-mono text-sm font-semibold ${isOverLimit ? "text-red-300" : "text-white"}`}>
          {formatNumber(used)} / {formatNumber(limit)}
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.max(0, Math.min(100, share))}%` }} />
      </div>
      {isOverLimit ? <p className="mt-1.5 text-xs font-semibold text-red-300">Over limit — upgrade to add more</p> : null}
    </div>
  );
}

function PlanUsageCard({ planUsage, loading, error, onRetry }: { planUsage: PlanUsage | undefined; loading: boolean; error: unknown; onRetry: () => void }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
      <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Billing</p>
            <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">Plan Usage</h2>
          </div>
          {planUsage ? (
            <span className="inline-flex rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-300">{planUsage.plan}</span>
          ) : null}
        </div>
      </div>
      <div className="p-5">
        {error ? (
          <SectionError message="Plan usage couldn't load" onRetry={onRetry} />
        ) : loading || !planUsage ? (
          <div className="space-y-5">
            <div className="h-10 animate-pulse rounded-xl bg-zinc-900" />
            <div className="h-10 animate-pulse rounded-xl bg-zinc-900" />
          </div>
        ) : (
          <div className="space-y-5">
            <PlanUsageRow label="Products" used={planUsage.products.used} limit={planUsage.products.limit} />
            <PlanUsageRow label="Staff accounts" used={planUsage.staffAccounts.used} limit={planUsage.staffAccounts.limit} />
          </div>
        )}
      </div>
    </div>
  );
}

function SetupCard({ title, text, href, icon: Icon }: { title: string; text: string; href: string; icon: ElementType }) {
  return (
    <Link
      href={href}
      className="group rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:p-6"
    >
      <div className="inline-flex rounded-2xl bg-zinc-900 p-4 transition group-hover:bg-emerald-950">
        <Icon className="h-6 w-6 text-zinc-400 group-hover:text-emerald-400" />
      </div>
      <h3 className="font-admin-heading mt-6 text-xl font-semibold tracking-tight text-white">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-zinc-400">{text}</p>
    </Link>
  );
}

function InsightPanel({
  title,
  eyebrow,
  actionHref,
  actionLabel,
  error,
  onRetry,
  children
}: {
  title: string;
  eyebrow: string;
  actionHref: string;
  actionLabel: string;
  error?: unknown;
  onRetry?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
      <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-800 bg-zinc-900 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">{eyebrow}</p>
          <h2 className="font-admin-heading mt-2 text-xl font-semibold tracking-tight text-white">{title}</h2>
        </div>
        <Link
          href={actionHref}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-bold uppercase tracking-[0.12em] text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
        >
          {actionLabel}
        </Link>
      </div>
      <div className="p-5">{error ? <SectionError message={errorMessage(error, `Couldn't load ${title.toLowerCase()}`)} onRetry={onRetry} /> : children}</div>
    </section>
  );
}

/** Per-section failure state — the rest of the Dashboard keeps working when only this one panel's request fails. */
function SectionError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-red-900/40 bg-red-950/20 px-4 py-8 text-center">
      <p className="text-sm font-semibold text-red-300">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-800/50 bg-red-950/40 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-red-200 transition hover:bg-red-900/40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      ) : null}
    </div>
  );
}

function RetryButton({ onClick, tone }: { onClick: () => void; tone: "red" | "amber" }) {
  const toneClass = tone === "red" ? "border-red-800/50 bg-red-950/40 text-red-200 hover:bg-red-900/40" : "border-amber-800/50 bg-amber-950/40 text-amber-200 hover:bg-amber-900/40";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${toneClass}`}
    >
      <RefreshCw className="h-3.5 w-3.5" />
      Retry
    </button>
  );
}

/** A quiet note (not a full-width banner) for a section that's mostly fine except one derived value that couldn't refresh. */
function InlineRetryNote({ message, onClick }: { message: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-800/40 bg-amber-950/30 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-amber-300 transition hover:bg-amber-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
    >
      <RefreshCw className="h-3.5 w-3.5" />
      {message} · Retry
    </button>
  );
}

function StatusBadge({ label }: { label: string }) {
  const normalized = label.toLowerCase();
  const tone =
    normalized.includes("delivered")
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : normalized.includes("cancelled") || normalized.includes("failed")
        ? "border-red-500/30 bg-red-500/10 text-red-300"
        : "border-amber-500/30 bg-amber-500/10 text-amber-300";

  return <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${tone}`}>{label}</span>;
}

// A separate component rather than reusing StatusBadge's substring matching:
// "Unpaid" contains the substring "paid", so a naive .includes("paid") check
// (which StatusBadge used to have, for order status values like "delivered")
// would wrongly color an unpaid order green. Payment status needs its own
// exact-match tone mapping.
function PaymentStatusBadge({ label }: { label: string }) {
  const normalized = label.toLowerCase();
  const tone =
    normalized === "paid"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : normalized === "failed"
        ? "border-red-500/30 bg-red-500/10 text-red-300"
        : normalized === "refunded"
          ? "border-zinc-600/40 bg-zinc-800/60 text-zinc-300"
          : "border-amber-500/30 bg-amber-500/10 text-amber-300";

  return <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${tone}`}>{label}</span>;
}

function InsightSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-14 animate-pulse rounded-2xl bg-zinc-900" />
      ))}
    </div>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 px-4 py-8 text-center">
      <p className="font-semibold text-white">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-zinc-500">{text}</p>
    </div>
  );
}

function OnboardingCard({ status, onDismiss, dismissing }: { status: OnboardingStatus; onDismiss: () => void; dismissing: boolean }) {
  const open = status.steps.filter((step) => !step.done);
  const mustFix = open.filter((step) => step.required);
  // Once dismissed, only real problems bring the card back.
  const suggestions = status.dismissed ? [] : open.filter((step) => !step.required);
  const done = status.dismissed ? [] : status.steps.filter((step) => step.done);
  const progressPercent = Math.round((status.completedCount / status.totalCount) * 100);

  return (
    <section className={`overflow-hidden rounded-3xl border bg-zinc-950 shadow-2xl ${mustFix.length ? "border-amber-500/40" : "border-emerald-500/20"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5">
        <div className="min-w-0">
          <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
            {mustFix.length
              ? `Fix ${mustFix.length === 1 ? "1 thing" : `${mustFix.length} things`} before you sell`
              : suggestions.length
                ? "Your store is ready to sell"
                : "You're all set up!"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            {status.completedCount} of {status.totalCount} steps done. This list updates by itself.
          </p>
        </div>
        {mustFix.length ? null : (
          <button
            type="button"
            onClick={onDismiss}
            disabled={dismissing}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-4 w-4" />
            Hide this list
          </button>
        )}
      </div>
      <div className="space-y-6 p-5">
        <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        {mustFix.length ? <SetupStepList title="Fix these first" steps={mustFix} /> : null}
        {suggestions.length ? <SetupStepList title="Good to have" steps={suggestions} /> : null}
        {done.length ? (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 transition hover:text-white">Show {done.length} finished {done.length === 1 ? "step" : "steps"}</summary>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {done.map((step) => (
                <li key={step.id} className="flex items-center gap-2 text-sm leading-6 text-zinc-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  {step.label}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  );
}

function SetupStepList({ title, steps }: { title: string; steps: OnboardingStatus["steps"] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-300">{title}</h3>
      <ul className="mt-3 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.required ? AlertTriangle : Circle;
          const content = (
            <>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${step.required ? "text-amber-400" : "text-zinc-500"}`} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-6 text-white">{step.label}</span>
                <span className="mt-1 block break-words text-sm leading-6 text-zinc-400">{step.description}</span>
              </span>
              {step.href ? <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500 transition group-hover:text-white" /> : null}
            </>
          );
          const box = `flex h-full items-start gap-3 rounded-2xl border p-4 ${step.required ? "border-amber-500/30 bg-amber-500/5" : "border-zinc-800 bg-zinc-900/60"}`;
          return (
            <li key={step.id}>
              {step.href ? (
                <Link href={step.href} className={`group ${box} transition hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60`}>
                  {content}
                </Link>
              ) : (
                <div className={box}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <p className="font-admin-mono mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function CustomerOverviewPanel({
  data,
  loading,
  error,
  onRetry,
  currencySymbol
}: {
  data: CustomerOverview | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  currencySymbol: string;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900 px-5 py-5">
        <div>
          <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Relationships</p>
          <h2 className="font-admin-heading mt-2 text-2xl font-semibold tracking-tight text-white">Customer overview</h2>
          <p className="mt-1 text-sm text-zinc-400">Who&apos;s actually buying, and how often they come back.</p>
        </div>
        <div className="flex items-center gap-3">
          {error ? <InlineRetryNote message="Customer data couldn't refresh" onClick={onRetry} /> : null}
          <Link
            href="/customers"
            className="font-admin-mono rounded text-xs font-bold uppercase tracking-[0.12em] text-emerald-400 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            View customers
          </Link>
        </div>
      </div>
      <div className="p-5">
        {error ? (
          <SectionError message="Couldn't load customer overview" onRetry={onRetry} />
        ) : loading || !data ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,1fr)]">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-4">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-2xl bg-zinc-900" />
              ))}
            </div>
            <InsightSkeleton rows={3} />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,1fr)]">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-4">
              <MiniStat label="Purchasers" value={formatNumber(data.purchasers)} />
              <MiniStat label="Repeat rate" value={data.repeatCustomerRate === null ? "New store" : `${data.repeatCustomerRate}%`} />
              <MiniStat label="Avg. lifetime value" value={formatMoney(data.averageLifetimeValue, currencySymbol)} />
            </div>
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Top customers</p>
              {data.topCustomers.length ? (
                <div className="mt-3 divide-y divide-zinc-800">
                  {data.topCustomers.map((customer) => (
                    <div key={customer.email} className="flex min-w-0 items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{customer.name}</p>
                        <p className="truncate text-xs text-zinc-500">{customer.email}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-admin-mono text-sm font-semibold text-white">{formatMoney(customer.totalSpent, currencySymbol)}</p>
                        <p className="text-xs text-zinc-500">
                          {formatNumber(customer.orderCount)} order{customer.orderCount === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3">
                  <EmptyState title="No purchases yet" text="Top customers will appear once real orders come through." />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
