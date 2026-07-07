// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import type { DashboardOverview } from "../analytics/types";
// import { apiFetch } from "../lib/api";
// import { getStoredUser } from "../lib/auth";

// type Overview = DashboardOverview["overview"];

// const formatMoney = (value?: number | null) => `PKR ${new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0)}`;

// const formatNumber = (value?: number | null) => new Intl.NumberFormat("en-PK").format(Number.isFinite(value ?? 0) ? value ?? 0 : 0);

// const percent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);

// const defaultOverview: Overview = {
//   totalProducts: 0,
//   activeProducts: 0,
//   lowStockProducts: 0,
//   totalCategories: 0,
//   totalOrders: 0,
//   pendingOrders: 0,
//   deliveredOrders: 0,
//   cancelledOrders: 0,
//   totalRevenue: 0,
//   todayRevenue: 0,
//   monthlyRevenue: 0,
//   totalCustomers: 0,
//   totalReviews: 0,
//   pendingReviews: 0,
//   activeCoupons: 0
// };

// const quickActions = [
//   { label: "Add product", href: "/products/new", description: "Create a new storefront item" },
//   { label: "Review orders", href: "/orders", description: "Process customer purchases" },
//   { label: "Moderate reviews", href: "/reviews", description: "Approve customer feedback" },
//   { label: "Edit homepage", href: "/website-builder/pages/home/sections/hero", description: "Polish the storefront entry" }
// ];

// export default function DashboardPage() {
//   const user = getStoredUser();
//   const [overview, setOverview] = useState<Overview>(defaultOverview);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState("");

//   const loadDashboard = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<DashboardOverview>("/api/analytics/overview");
//       setOverview(response.data?.overview ?? defaultOverview);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load dashboard overview");
//       setOverview(defaultOverview);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     void loadDashboard();
//   }, []);

//   const healthItems = useMemo(
//     () => [
//       {
//         label: "Order queue",
//         value: overview.pendingOrders,
//         total: overview.totalOrders,
//         detail: `${formatNumber(overview.pendingOrders)} pending`,
//         href: "/orders",
//         tone: overview.pendingOrders > 0 ? "amber" : "emerald"
//       },
//       {
//         label: "Low stock",
//         value: overview.lowStockProducts,
//         total: Math.max(overview.totalProducts, 1),
//         detail: `${formatNumber(overview.lowStockProducts)} products need attention`,
//         href: "/inventory",
//         tone: overview.lowStockProducts > 0 ? "amber" : "emerald"
//       },
//       {
//         label: "Review moderation",
//         value: overview.pendingReviews,
//         total: Math.max(overview.totalReviews, 1),
//         detail: `${formatNumber(overview.pendingReviews)} pending reviews`,
//         href: "/reviews",
//         tone: overview.pendingReviews > 0 ? "amber" : "emerald"
//       }
//     ],
//     [overview]
//   );

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//             <div className="grid gap-5 border-b border-slate-100 bg-slate-950 p-5 text-white sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
//               <div>
//                 <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Admin dashboard</p>
//                 <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Welcome, {user?.name ?? "Admin"}</h1>
//                 <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
//                   Your ShopPilot control room for orders, products, customers, content, and store operations.
//                 </p>
//               </div>
//               <div className="flex flex-wrap gap-2">
//                 <Link href="/analytics" className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-950 shadow-sm transition hover:bg-slate-100">
//                   View analytics
//                 </Link>
//                 <button
//                   type="button"
//                   onClick={() => void loadDashboard()}
//                   disabled={isLoading}
//                   className="rounded-xl border border-white/20 px-4 py-3 text-sm font-black text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
//                 >
//                   {isLoading ? "Refreshing..." : "Refresh"}
//                 </button>
//               </div>
//             </div>
//             <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
//               <MetricCard label="Total revenue" value={formatMoney(overview.totalRevenue)} helper="Delivered order revenue" loading={isLoading} />
//               <MetricCard label="This month" value={formatMoney(overview.monthlyRevenue)} helper="Current month revenue" loading={isLoading} />
//               <MetricCard label="Today" value={formatMoney(overview.todayRevenue)} helper="Today delivered revenue" loading={isLoading} />
//               <MetricCard label="Customers" value={formatNumber(overview.totalCustomers)} helper="Registered customer accounts" loading={isLoading} />
//             </div>
//           </section>

//           {error ? (
//             <section className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
//               {error}
//             </section>
//           ) : null}

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <MetricCard label="Orders" value={formatNumber(overview.totalOrders)} helper={`${formatNumber(overview.deliveredOrders)} delivered`} href="/orders" loading={isLoading} />
//             <MetricCard label="Products" value={formatNumber(overview.totalProducts)} helper={`${formatNumber(overview.activeProducts)} active products`} href="/products" loading={isLoading} />
//             <MetricCard label="Categories" value={formatNumber(overview.totalCategories)} helper="Storefront navigation groups" href="/categories" loading={isLoading} />
//             <MetricCard label="Active coupons" value={formatNumber(overview.activeCoupons)} helper="Promotions available now" href="/coupons" loading={isLoading} />
//           </section>

//           <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
//             <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
//               <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
//                 <div>
//                   <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Operations</p>
//                   <h2 className="mt-1 text-xl font-black text-slate-950">Store health</h2>
//                   <p className="mt-1 text-sm text-slate-500">The areas most likely to need admin attention today.</p>
//                 </div>
//               </div>
//               <div className="mt-5 grid gap-3 lg:grid-cols-3">
//                 {healthItems.map((item) => (
//                   <HealthCard key={item.label} {...item} loading={isLoading} />
//                 ))}
//               </div>
//             </section>

//             <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
//               <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Quick actions</p>
//               <h2 className="mt-1 text-xl font-black text-slate-950">Next best tasks</h2>
//               <div className="mt-5 space-y-3">
//                 {quickActions.map((action) => (
//                   <Link key={action.href} href={action.href} className="block rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300 hover:bg-white hover:shadow-sm">
//                     <p className="font-black text-slate-950">{action.label}</p>
//                     <p className="mt-1 text-sm leading-5 text-slate-500">{action.description}</p>
//                   </Link>
//                 ))}
//               </div>
//             </section>
//           </section>

//           <section className="grid gap-4 md:grid-cols-3">
//             <SetupCard title="Commerce" text="Products, inventory, coupons, and orders are the daily operating core." href="/products" />
//             <SetupCard title="Customer CRM" text="Review customers, feedback, and contact history before client demos." href="/customers" />
//             <SetupCard title="Website builder" text="Adjust homepage and product page presentation from CMS controls." href="/website-builder/pages/product-detail" />
//           </section>
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function MetricCard({ label, value, helper, href, loading }: { label: string; value: string; helper: string; href?: string; loading: boolean }) {
//   const card = (
//     <article className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
//       <p className="text-sm font-black text-slate-500">{label}</p>
//       {loading ? <div className="mt-4 h-8 w-28 animate-pulse rounded bg-slate-100" /> : <p className="mt-3 text-2xl font-black text-slate-950">{value}</p>}
//       <p className="mt-2 text-sm leading-5 text-slate-500">{helper}</p>
//     </article>
//   );

//   return href ? <Link href={href}>{card}</Link> : card;
// }

// function HealthCard({
//   label,
//   value,
//   total,
//   detail,
//   href,
//   tone,
//   loading
// }: {
//   label: string;
//   value: number;
//   total: number;
//   detail: string;
//   href: string;
//   tone: string;
//   loading: boolean;
// }) {
//   const progress = loading ? 0 : percent(value, total);
//   const toneClass = tone === "amber" ? "bg-amber-500" : "bg-emerald-500";

//   return (
//     <Link href={href} className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300 hover:bg-white hover:shadow-sm">
//       <div className="flex items-center justify-between gap-3">
//         <p className="font-black text-slate-950">{label}</p>
//         <span className={`h-2.5 w-2.5 rounded-full ${toneClass}`} />
//       </div>
//       {loading ? <div className="mt-4 h-7 w-16 animate-pulse rounded bg-slate-200" /> : <p className="mt-3 text-2xl font-black text-slate-950">{formatNumber(value)}</p>}
//       <p className="mt-1 text-sm leading-5 text-slate-500">{detail}</p>
//       <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200">
//         <div className={`h-full rounded-full ${toneClass}`} style={{ width: `${Math.min(100, progress)}%` }} />
//       </div>
//     </Link>
//   );
// }

// function SetupCard({ title, text, href }: { title: string; text: string; href: string }) {
//   return (
//     <Link href={href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
//       <h2 className="text-lg font-black text-slate-950">{title}</h2>
//       <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
//     </Link>
//   );
// }
 
//---- was the original ----//



// try to improve ui just 
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { 
  TrendingUp, Users, Package, ShoppingCart, Star, Award, 
  RefreshCw, AlertTriangle, ArrowRight 
} from "lucide-react";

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

const formatNumber = (value?: number | null) => 
  new Intl.NumberFormat("en-PK").format(toSafeNumber(value));

const formatCompactNumber = (value?: number | null) => {
  const number = toSafeNumber(value);
  return new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: number >= 1000 ? 1 : 0,
    notation: number >= 1000 ? "compact" : "standard"
  }).format(number);
};

const percent = (value: number, total: number) => total > 0 ? Math.round((value / total) * 100) : 0;

const defaultOverview: Overview = {
  totalProducts: 0, activeProducts: 0, lowStockProducts: 0,
  totalCategories: 0, totalOrders: 0, pendingOrders: 0,
  deliveredOrders: 0, cancelledOrders: 0, totalRevenue: 0,
  todayRevenue: 0, monthlyRevenue: 0, totalCustomers: 0,
  totalReviews: 0, pendingReviews: 0, activeCoupons: 0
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

  const healthItems = useMemo(() => [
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
  ], [overview]);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto min-h-screen w-full max-w-[1800px] space-y-6 sm:space-y-8">

          {/* Cinematic Dark Hero */}
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-900 to-black p-5 sm:p-7 lg:p-10 2xl:p-12">
            <div className="absolute inset-0 bg-[radial-gradient(#22c55e10_1px,transparent_1px)] [background-size:50px_50px]" />
            
            <div className="relative z-10 flex min-w-0 flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <div className="font-admin-mono inline-flex max-w-full items-center gap-2 border border-emerald-500/20 bg-emerald-950/50 px-3 py-1 text-[11px] tracking-widest text-emerald-400 sm:px-4">
                  <span className="truncate">SHOPPILOT CONTROL CENTER</span>
                  <span className="hidden">
                  SHOPPILOT • CONTROL CENTER
                  </span>
                </div>
                <h1 className="font-admin-heading mt-5 max-w-5xl break-words text-3xl font-semibold tracking-tight text-white sm:text-4xl xl:text-5xl 2xl:text-6xl">
                  Welcome back, {user?.name ?? "Admin"}
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-300 sm:text-base lg:text-lg">
                  Complete overview of your store performance and operations.
                </p>
              </div>

              <div className="flex min-w-0 flex-col gap-3 sm:flex-row xl:shrink-0">
                <Link
                  href="/analytics"
                  className="font-admin-heading group flex h-12 items-center justify-center gap-3 border border-emerald-500 bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 shadow-[0_14px_34px_rgba(16,185,129,0.18)] transition-all hover:border-emerald-400 hover:bg-emerald-400 active:scale-[0.985] sm:px-6"
                >
                  View Analytics
                  <TrendingUp className="w-5 h-5" />
                </Link>
                <button
                  onClick={() => void loadDashboard()}
                  disabled={isLoading}
                  className="font-admin-heading flex h-12 items-center justify-center gap-3 border border-zinc-700 px-5 text-sm font-semibold text-white transition-all hover:border-zinc-600 disabled:opacity-60 sm:px-6"
                >
                  <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-6 text-red-400">
              {error}
            </div>
          )}

          {/* Revenue Section */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4 2xl:gap-5">
            <MetricCard label="Total Revenue" value={formatMoney(overview.totalRevenue)} helper="All-time delivered" icon={TrendingUp} loading={isLoading} />
            <MetricCard label="This Month" value={formatMoney(overview.monthlyRevenue)} helper="Current month" icon={Award} loading={isLoading} />
            <MetricCard label="Today" value={formatMoney(overview.todayRevenue)} helper="Delivered today" icon={ShoppingCart} loading={isLoading} />
            <MetricCard label="Customers" value={formatNumber(overview.totalCustomers)} helper="Registered accounts" icon={Users} loading={isLoading} />
          </section>

          {/* Store Metrics */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4 2xl:gap-5">
            <MetricCard label="Total Orders" value={formatCompactNumber(overview.totalOrders)} helper={`${formatNumber(overview.deliveredOrders)} delivered`} href="/orders" loading={isLoading} />
            <MetricCard label="Products" value={formatCompactNumber(overview.totalProducts)} helper={`${formatNumber(overview.activeProducts)} active`} href="/products" loading={isLoading} />
            <MetricCard label="Categories" value={formatCompactNumber(overview.totalCategories)} helper="Navigation groups" href="/categories" loading={isLoading} />
            <MetricCard label="Active Coupons" value={formatCompactNumber(overview.activeCoupons)} helper="Running promotions" href="/coupons" loading={isLoading} />
          </section>

          <div className="grid min-w-0 gap-5 2xl:grid-cols-[minmax(0,2fr)_minmax(320px,0.9fr)]">
            {/* Store Health */}
            <section className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 xl:p-7 2xl:p-8">
              <div className="mb-6 sm:mb-8">
                <p className="font-admin-mono text-xs tracking-widest text-emerald-400">OPERATIONS</p>
                <h2 className="font-admin-heading mt-2 text-2xl font-semibold text-white sm:text-3xl">Store Health</h2>
                <p className="text-zinc-400 mt-1">Areas needing attention</p>
              </div>

              <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4 2xl:gap-5">
                {healthItems.map((item) => (
                  <HealthCard key={item.label} {...item} loading={isLoading} />
                ))}
              </div>
            </section>

            {/* Quick Actions */}
            <section className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 xl:p-7 2xl:p-8">
              <p className="font-admin-mono text-xs tracking-widest text-emerald-400">QUICK ACCESS</p>
              <h2 className="font-admin-heading mb-6 mt-2 text-2xl font-semibold text-white sm:text-3xl">Quick Actions</h2>

              <div className="space-y-4">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex min-w-0 items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-all duration-300 hover:border-emerald-500/30 hover:bg-zinc-900/70 sm:p-5"
                  >
                    <div className="shrink-0 rounded-xl bg-zinc-800 p-3 transition group-hover:bg-emerald-950">
                      <action.icon className="h-5 w-5 text-zinc-400 group-hover:text-emerald-400 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-white sm:text-lg">{action.label}</p>
                      <p className="text-zinc-400 text-sm mt-1">{action.description}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition" />
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Bottom Section */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4 2xl:gap-5">
            <SetupCard title="Commerce" text="Products, inventory, coupons, and orders are the daily operating core." href="/products" icon={Package} />
            <SetupCard title="Customer CRM" text="Review customers, feedback, and contact history before client demos." href="/customers" icon={Users} />
            <SetupCard title="Website Builder" text="Adjust homepage and product page presentation from CMS controls." href="/website-builder/pages/product-detail" icon={Award} />
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK PREMIUM COMPONENTS ==================== */

function MetricCard({ label, value, helper, href, icon: Icon, loading }: {
  label: string; value: string; helper: string; href?: string; icon?: React.ElementType; loading: boolean;
}) {
  const content = (
    <div className="group h-full min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/30 sm:p-6 2xl:p-7">
      <div className="flex min-w-0 items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-admin-mono text-xs font-medium uppercase tracking-widest text-zinc-500">{label}</p>
          {loading ? (
            <div className="mt-5 h-10 w-32 max-w-full animate-pulse rounded-xl bg-zinc-900" />
          ) : (
            <p className="font-admin-mono mt-4 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl 2xl:text-4xl">{value}</p>
          )}
        </div>
        {Icon && (
          <div className="shrink-0 rounded-xl bg-zinc-900 p-3 transition group-hover:bg-emerald-950/50">
            <Icon className="h-6 w-6 text-zinc-400 group-hover:text-emerald-400 2xl:h-7 2xl:w-7" />
          </div>
        )}
      </div>
      <p className="mt-6 text-sm leading-5 text-zinc-400">{helper}</p>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

function HealthCard({ label, value, total, detail, href, tone, loading, icon: Icon }: {
  label: string; value: number; total: number; detail: string; href: string; tone: string; loading: boolean; icon: React.ElementType;
}) {
  const progress = loading ? 0 : percent(value, total);
  const isWarning = tone === "amber";
  const statusLabel = loading ? "Checking" : isWarning ? "Attention" : "Healthy";

  return (
    <Link
      href={href}
      className="group block min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/30 sm:p-6 2xl:p-7"
    >
      <div className="mb-6 min-w-0">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-xl bg-zinc-900 p-3">
            <Icon className="h-5 w-5 text-zinc-400" />
          </div>
          <p className="font-admin-heading min-w-0 flex-1 text-base font-semibold leading-5 text-white 2xl:text-lg">{label}</p>
        </div>
        <span className={`mt-4 inline-flex max-w-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${isWarning ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}>
          {statusLabel}
        </span>
      </div>

      {loading ? (
        <div className="h-11 w-28 max-w-full animate-pulse rounded-xl bg-zinc-900" />
      ) : (
        <p className="font-admin-mono break-words text-3xl font-semibold tracking-tight text-white sm:text-4xl">{formatCompactNumber(value)}</p>
      )}

      <p className="mt-3 text-sm leading-5 text-zinc-400">{detail}</p>

      <div className="mt-7 grid grid-cols-2 gap-2 border-t border-zinc-800 pt-4">
        <div>
          <p className="font-admin-mono text-[10px] font-black uppercase tracking-[0.14em] text-zinc-600">Share</p>
          <p className="font-admin-mono mt-1 text-sm font-semibold text-zinc-200">{Math.min(100, progress)}%</p>
        </div>
        <div className="text-right">
          <p className="font-admin-mono text-[10px] font-black uppercase tracking-[0.14em] text-zinc-600">Priority</p>
          <p className={`mt-1 text-sm font-semibold ${isWarning ? "text-amber-300" : "text-emerald-300"}`}>
            {isWarning ? "Review" : "Clear"}
          </p>
        </div>
      </div>
    </Link>
  );
}

function SetupCard({ title, text, href, icon: Icon }: { title: string; text: string; href: string; icon: React.ElementType; }) {
  return (
    <Link
      href={href}
      className="group min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/30 sm:p-6 2xl:p-8"
    >
      <div className="inline-flex rounded-xl bg-zinc-900 p-4 transition group-hover:bg-emerald-950">
        <Icon className="h-7 w-7 text-zinc-400 group-hover:text-emerald-400" />
      </div>
      <h3 className="font-admin-heading mt-7 break-words text-xl font-semibold tracking-tight text-white 2xl:text-2xl">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-zinc-400 2xl:text-base">{text}</p>
    </Link>
  );
}
