"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { DashboardOverview, OrderAnalytics, ProductAnalytics, RecentActivity, SalesAnalytics } from "./types";

const periods = ["daily", "weekly", "monthly", "yearly"] as const;
type SalesPeriod = (typeof periods)[number];

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const defaultCurrencySymbol = "PKR";
const formatMoney = (value: number, currencySymbol: string) => `${currencySymbol} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const readText = (record: Record<string, unknown>, key: string) => {
  const value = record[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
};
const readDate = (record: Record<string, unknown>) => {
  const value = record.createdAt;
  return typeof value === "string" ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(value)) : "No date";
};

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<DashboardOverview["overview"] | null>(null);
  const [sales, setSales] = useState<SalesAnalytics | null>(null);
  const [orders, setOrders] = useState<OrderAnalytics | null>(null);
  const [products, setProducts] = useState<ProductAnalytics | null>(null);
  const [activity, setActivity] = useState<RecentActivity | null>(null);
  const [period, setPeriod] = useState<SalesPeriod>("monthly");
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(currentMonth));
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [activityLimit, setActivityLimit] = useState("5");
  const [currencySymbol, setCurrencySymbol] = useState(defaultCurrencySymbol);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const salesQuery = useMemo(() => new URLSearchParams({ period, year, month }).toString(), [period, year, month]);
  const productQuery = useMemo(() => new URLSearchParams({ lowStockThreshold }).toString(), [lowStockThreshold]);
  const activityQuery = useMemo(() => new URLSearchParams({ limit: activityLimit }).toString(), [activityLimit]);

  const loadAnalytics = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [overviewResponse, salesResponse, orderResponse, productResponse, activityResponse, settingsResponse] = await Promise.all([
        apiFetch<DashboardOverview>("/api/analytics/overview"),
        apiFetch<SalesAnalytics>(`/api/analytics/sales?${salesQuery}`),
        apiFetch<OrderAnalytics>("/api/analytics/orders"),
        apiFetch<ProductAnalytics>(`/api/analytics/products?${productQuery}`),
        apiFetch<RecentActivity>(`/api/analytics/recent-activity?${activityQuery}`),
        apiFetch<{ settings: { currency: string; currencySymbol: string } }>("/api/settings")
      ]);
      setOverview(overviewResponse.data?.overview ?? null);
      setSales(salesResponse.data ?? null);
      setOrders(orderResponse.data ?? null);
      setProducts(productResponse.data ?? null);
      setActivity(activityResponse.data ?? null);
      setCurrencySymbol(settingsResponse.data?.settings.currencySymbol || defaultCurrencySymbol);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load analytics");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, [salesQuery, productQuery, activityQuery]);

  const maxRevenue = Math.max(...(sales?.chartData.map((item) => item.revenue) ?? [0]), 1);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Analytics</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Business Analytics</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Track sales, order health, product movement, and recent operational activity.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">Back to dashboard</Link>
          </section>

          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryCard label="Total revenue" value={formatMoney(overview?.totalRevenue ?? 0, currencySymbol)} />
            <SummaryCard label="Monthly revenue" value={formatMoney(overview?.monthlyRevenue ?? 0, currencySymbol)} />
            <SummaryCard label="Orders" value={String(overview?.totalOrders ?? 0)} />
            <SummaryCard label="Customers" value={String(overview?.totalCustomers ?? 0)} />
            <SummaryCard label="Products" value={String(overview?.totalProducts ?? 0)} />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryCard label="Pending orders" value={String(overview?.pendingOrders ?? 0)} />
            <SummaryCard label="Delivered" value={String(overview?.deliveredOrders ?? 0)} />
            <SummaryCard label="Cancelled" value={String(overview?.cancelledOrders ?? 0)} />
            <SummaryCard label="Low stock" value={String(overview?.lowStockProducts ?? 0)} />
            <SummaryCard label="Pending reviews" value={String(overview?.pendingReviews ?? 0)} />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
            <div className="grid gap-3 md:grid-cols-5">
              <Select value={period} onChange={(value) => setPeriod(value as SalesPeriod)} options={periods} label="Sales period" />
              <Input label="Year" value={year} onChange={setYear} type="number" />
              <Input label="Month" value={month} onChange={setMonth} type="number" />
              <Input label="Low stock threshold" value={lowStockThreshold} onChange={setLowStockThreshold} type="number" />
              <Input label="Activity limit" value={activityLimit} onChange={setActivityLimit} type="number" />
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]">
            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Sales performance</h2>
                  <p className="text-sm text-zinc-500">{sales?.totalOrders ?? 0} orders / AOV {formatMoney(sales?.averageOrderValue ?? 0, currencySymbol)}</p>
                </div>
                <p className="text-2xl font-semibold text-white">{formatMoney(sales?.totalRevenue ?? 0, currencySymbol)}</p>
              </div>
              <div className="mt-5 flex h-64 items-end gap-2 overflow-x-auto border-b border-zinc-800 pb-3">
                {isLoading ? (
                  <div className="flex h-full flex-1 items-center justify-center text-sm text-zinc-500">Loading sales analytics...</div>
                ) : sales?.chartData.length ? (
                  sales.chartData.map((item) => (
                    <div key={item.label} className="flex min-w-10 flex-1 flex-col items-center justify-end gap-2">
                      <div className="w-full rounded-t bg-emerald-500" style={{ height: `${Math.max((item.revenue / maxRevenue) * 210, item.revenue ? 8 : 2)}px` }} title={`${item.label}: ${formatMoney(item.revenue, currencySymbol)}`} />
                      <span className="text-xs font-semibold text-zinc-500">{item.label}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex h-full flex-1 items-center justify-center text-sm text-zinc-500">No sales data found.</div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
              <h2 className="text-lg font-semibold text-white">Order status</h2>
              <div className="mt-4 space-y-3">
                {(orders?.statusBreakdown ?? []).map((item) => (
                  <MetricRow key={item.status} label={formatLabel(item.status)} value={item.count} total={orders?.totalOrders ?? 0} />
                ))}
              </div>
            </section>
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
              <h2 className="text-lg font-semibold text-white">Top selling products</h2>
              <div className="mt-4 divide-y divide-zinc-800">
                {products?.topSellingProducts.length ? products.topSellingProducts.map((product) => (
                  <div key={product.product} className="flex items-center gap-3 py-3">
                    <div className="h-12 w-12 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{product.name}</p>
                      <p className="text-sm text-zinc-500">{product.totalSold} sold</p>
                    </div>
                    <p className="font-semibold text-white">{formatMoney(product.revenue, currencySymbol)}</p>
                  </div>
                )) : <EmptyText text="No top sellers yet." />}
              </div>
            </section>

            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
              <h2 className="text-lg font-semibold text-white">Low stock products</h2>
              <div className="mt-4 divide-y divide-zinc-800">
                {products?.lowStockList.length ? products.lowStockList.map((product) => (
                  <div key={product._id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{product.name}</p>
                      <p className="text-sm text-zinc-500">{product.slug}</p>
                    </div>
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">{product.stock} left</span>
                  </div>
                )) : <EmptyText text="No low stock products at this threshold." />}
              </div>
            </section>
          </section>

          <section className="grid gap-6 xl:grid-cols-4">
            <ActivityList title="Recent orders" items={activity?.recentOrders ?? []} primaryKey="customerName" fallbackKey="customerEmail" />
            <ActivityList title="Recent products" items={activity?.recentProducts ?? []} primaryKey="name" fallbackKey="slug" />
            <ActivityList title="Recent reviews" items={activity?.recentReviews ?? []} primaryKey="title" fallbackKey="customerName" />
            <ActivityList title="Recent coupons" items={activity?.recentCoupons ?? []} primaryKey="code" fallbackKey="name" />
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700"><p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p></article>;
}

function MetricRow({ label, value, total }: { label: string; value: number; total: number }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return <div><div className="flex justify-between text-sm"><span className="font-semibold text-zinc-300">{label}</span><span className="text-zinc-500">{value}</span></div><div className="mt-2 h-2 rounded-full bg-zinc-800"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${percent}%` }} /></div></div>;
}

function ActivityList({ title, items, primaryKey, fallbackKey }: { title: string; items: Array<Record<string, unknown>>; primaryKey: string; fallbackKey: string }) {
  return <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl"><h2 className="text-lg font-semibold text-white">{title}</h2><div className="mt-4 divide-y divide-zinc-800">{items.length ? items.map((item, index) => <div key={`${title}-${index}`} className="py-3"><p className="truncate font-semibold text-white">{readText(item, primaryKey) || readText(item, fallbackKey) || "Record"}</p><p className="mt-1 text-sm text-zinc-500">{readDate(item)}</p></div>) : <EmptyText text="No recent records." />}</div></section>;
}

function EmptyText({ text }: { text: string }) {
  return <div className="py-8 text-center text-sm text-zinc-500">{text}</div>;
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">{options.map((option) => <option key={option} value={option}>{formatLabel(option)}</option>)}</select></label>;
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" /></label>;
}
