"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";
import { AlertTriangle, ArrowRight, Award, Package, RefreshCw, ShoppingCart, Star, TrendingUp, Users } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import type { DashboardOverview } from "../analytics/types";
import { apiFetch } from "../lib/api";
import { getStoredUser } from "../lib/auth";

type Overview = DashboardOverview["overview"];

const toSafeNumber = (value?: number | null) => (Number.isFinite(value ?? 0) ? value ?? 0 : 0);

const formatMoney = (value?: number | null) => {
  const amount = toSafeNumber(value);
  const formatter = new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: amount >= 1000 ? 1 : 0,
    notation: amount >= 1000 ? "compact" : "standard"
  });
  return `PKR ${formatter.format(amount)}`;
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
  totalCustomers: 0,
  totalReviews: 0,
  pendingReviews: 0,
  activeCoupons: 0
};

const quickActions = [
  { label: "Add product", href: "/products/new", icon: Package, description: "Create a new storefront item" },
  { label: "Review orders", href: "/orders", icon: ShoppingCart, description: "Process customer purchases" },
  { label: "Moderate reviews", href: "/reviews", icon: Star, description: "Approve customer feedback" },
  { label: "Edit homepage", href: "/website-builder/pages/home/sections/hero", icon: Award, description: "Polish the storefront entry" }
];

export default function DashboardPage() {
  const user = getStoredUser();
  const [overview, setOverview] = useState<Overview>(defaultOverview);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiFetch<DashboardOverview>("/api/analytics/overview");
      setOverview(response.data?.overview ?? defaultOverview);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load dashboard overview");
      setOverview(defaultOverview);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const healthItems = useMemo(
    () => [
      {
        label: "Order queue",
        value: overview.pendingOrders,
        total: overview.totalOrders,
        detail: `${formatNumber(overview.pendingOrders)} pending`,
        href: "/orders",
        tone: overview.pendingOrders > 0 ? "amber" : "emerald",
        icon: ShoppingCart
      },
      {
        label: "Low stock",
        value: overview.lowStockProducts,
        total: Math.max(overview.totalProducts, 1),
        detail: `${formatNumber(overview.lowStockProducts)} products need attention`,
        href: "/inventory",
        tone: overview.lowStockProducts > 0 ? "amber" : "emerald",
        icon: AlertTriangle
      },
      {
        label: "Review moderation",
        value: overview.pendingReviews,
        total: Math.max(overview.totalReviews, 1),
        detail: `${formatNumber(overview.pendingReviews)} pending reviews`,
        href: "/reviews",
        tone: overview.pendingReviews > 0 ? "amber" : "emerald",
        icon: Star
      }
    ],
    [overview]
  );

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
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  View Analytics
                  <TrendingUp className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  disabled={isLoading}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>
          </section>

          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
            <MetricCard label="Total Revenue" value={formatMoney(overview.totalRevenue)} helper="All-time delivered" icon={TrendingUp} loading={isLoading} />
            <MetricCard label="This Month" value={formatMoney(overview.monthlyRevenue)} helper="Current month" icon={Award} loading={isLoading} />
            <MetricCard label="Today" value={formatMoney(overview.todayRevenue)} helper="Delivered today" icon={ShoppingCart} loading={isLoading} />
            <MetricCard label="Customers" value={formatNumber(overview.totalCustomers)} helper="Registered accounts" icon={Users} loading={isLoading} />
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
            <MetricCard label="Total Orders" value={formatCompactNumber(overview.totalOrders)} helper={`${formatNumber(overview.deliveredOrders)} delivered`} href="/orders" loading={isLoading} />
            <MetricCard label="Products" value={formatCompactNumber(overview.totalProducts)} helper={`${formatNumber(overview.activeProducts)} active`} href="/products" loading={isLoading} />
            <MetricCard label="Categories" value={formatCompactNumber(overview.totalCategories)} helper="Navigation groups" href="/categories" loading={isLoading} />
            <MetricCard label="Active Coupons" value={formatCompactNumber(overview.activeCoupons)} helper="Running promotions" href="/coupons" loading={isLoading} />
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
                  <HealthCard key={item.label} {...item} loading={isLoading} />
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
                    className="group flex min-w-0 items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 transition hover:border-emerald-500/30"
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
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">
            <SetupCard title="Commerce" text="Products, inventory, coupons, and orders are the daily operating core." href="/products" icon={Package} />
            <SetupCard title="Customer CRM" text="Review customers, feedback, and contact history before client demos." href="/customers" icon={Users} />
            <SetupCard title="Website Builder" text="Adjust homepage and product page presentation from CMS controls." href="/website-builder/pages/product-detail" icon={Award} />
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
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
  const progress = loading ? 0 : percent(value, total);
  const isWarning = tone === "amber";
  const statusLabel = loading ? "Checking" : isWarning ? "Attention" : "Healthy";

  return (
    <Link href={href} className="group block rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/30">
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
        <div className={`h-full rounded-full ${isWarning ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${Math.min(100, progress)}%` }} />
      </div>
    </Link>
  );
}

function SetupCard({ title, text, href, icon: Icon }: { title: string; text: string; href: string; icon: ElementType }) {
  return (
    <Link href={href} className="group rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-emerald-500/30 sm:p-6">
      <div className="inline-flex rounded-2xl bg-zinc-900 p-4 transition group-hover:bg-emerald-950">
        <Icon className="h-6 w-6 text-zinc-400 group-hover:text-emerald-400" />
      </div>
      <h3 className="font-admin-heading mt-6 text-xl font-semibold tracking-tight text-white">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-zinc-400">{text}</p>
    </Link>
  );
}
