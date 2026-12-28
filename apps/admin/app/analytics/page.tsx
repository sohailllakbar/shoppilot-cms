"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { customerAddress } from "../customers/customerText";
import { ListRow, Nothing, Panel } from "../dashboard/Panel";
import { SalesPanel } from "../dashboard/SalesPanel";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { statusName } from "../orders/steps";
import type { OrderStatus } from "../orders/types";
import type { CustomerOverview, DashboardOverview, OrderAnalytics, ProductAnalytics, SalesAnalytics } from "./types";

const thisYear = new Date().getFullYear();
const shortNumber = new Intl.NumberFormat("en-PK", { notation: "compact", maximumFractionDigits: 1 });

export default function AnalyticsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Analytics />
      </AdminLayout>
    </AuthGuard>
  );
}

/** The numbers behind the dashboard: longer times, all products, best customers. */
function Analytics() {
  const { formatMoney } = useMoney();
  const overview = useData<DashboardOverview>("/api/analytics/overview");
  const orders = useData<OrderAnalytics>("/api/analytics/orders");
  const products = useData<ProductAnalytics>("/api/analytics/products?lowStockThreshold=5");
  const customers = useData<CustomerOverview>("/api/analytics/customers");
  const total = overview.data?.overview;
  const people = customers.data;

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Analytics</h1>
        <p className="mt-2 text-base leading-7 text-zinc-400">How your store is doing over time.</p>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SalesPanel />
        <YearPanel />
      </div>
      <Panel title="Since you started" error={overview.error} onRetry={() => void overview.mutate()} isLoading={!total}>
        {total ? <Numbers items={[["Sales", formatMoney(Math.round(total.totalRevenue))], ["Given back to customers", formatMoney(Math.round(total.refundedRevenue))], ["Orders", total.totalOrders], ["Customer accounts", total.totalCustomers]]} /> : null}
      </Panel>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Where your orders are" link={["All orders", "/orders"]} error={orders.error} onRetry={() => void orders.mutate()} isLoading={!orders.data}>
          {orders.data?.totalOrders ? (
            <ul className="space-y-4 p-4 sm:p-5">
              {orders.data.statusBreakdown.map(({ status, count }) => (
                <li key={status}>
                  <span className="flex justify-between gap-3 text-sm text-zinc-300"><span>{statusName[status as OrderStatus] ?? status}</span><span className="font-semibold text-white">{count}</span></span>
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-zinc-800"><span className="block h-full rounded-full bg-emerald-400" style={{ width: `${(count / orders.data!.totalOrders) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          ) : <Nothing>No orders yet.</Nothing>}
        </Panel>
        <Panel title="Your customers" link={["All customers", "/customers"]} error={customers.error} onRetry={() => void customers.mutate()} isLoading={!people}>
          {people?.purchasers ? (
            <>
              <Numbers items={[["People who bought", people.purchasers], ["Bought again", `${people.repeatCustomerRate ?? 0}%`], ["One customer spends", formatMoney(Math.round(people.averageLifetimeValue))]]} />
              <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
                {people.topCustomers.map((customer) => <ListRow key={customer.email} href={customerAddress(customer.email)} title={customer.name || customer.email} text={`${customer.orderCount} ${customer.orderCount === 1 ? "order" : "orders"}`} end={formatMoney(customer.totalSpent)} />)}
              </ul>
            </>
          ) : <Nothing>Your best customers will stand here.</Nothing>}
        </Panel>
        <Panel title="Best sellers" error={products.error} onRetry={() => void products.mutate()} isLoading={!products.data}>
          {products.data?.topSellingProducts.length ? (
            <ul className="divide-y divide-zinc-800">
              {products.data.topSellingProducts.map((product) => <ListRow key={product.product} image={product.image} title={product.name} text={`${product.totalSold} sold${product.growthPercent ? `, ${Math.abs(product.growthPercent)}% ${product.growthPercent > 0 ? "more" : "less"} than the month before` : ""}`} end={formatMoney(product.revenue)} />)}
            </ul>
          ) : <Nothing>Your most sold products will stand here.</Nothing>}
        </Panel>
        <Panel title="Almost sold out" error={products.error} onRetry={() => void products.mutate()} isLoading={!products.data}>
          {products.data?.lowStockList.length ? (
            <ul className="divide-y divide-zinc-800">
              {products.data.lowStockList.map((product) => <ListRow key={product._id} href={`/products/${product._id}`} image={product.images[0] ?? ""} title={product.name} text={product.daysOfCover === null ? "Not sold in the last 30 days" : `Enough for about ${product.daysOfCover} days`} end={<span className="text-amber-300">{product.stock} left</span>} />)}
            </ul>
          ) : <Nothing>No product is running out.</Nothing>}
        </Panel>
      </div>
    </div>
  );
}

function Numbers({ items }: { items: Array<[label: string, value: string | number]> }) {
  return (
    <dl className="flex flex-wrap gap-px bg-zinc-800">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 flex-1 basis-36 bg-zinc-950 p-4 sm:p-5">
          <dt className="text-sm text-zinc-400">{label}</dt>
          <dd className="mt-1 break-words text-lg font-semibold leading-7 text-white sm:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One year, one bar for each month. */
function YearPanel() {
  const { formatMoney } = useMoney();
  const [year, setYear] = useState(thisYear);
  const { data, error, mutate } = useData<SalesAnalytics>(`/api/analytics/sales?period=monthly&year=${year}&month=1`);

  return (
    <Panel
      title="Month by month"
      hint={data ? `${formatMoney(Math.round(data.totalRevenue))} from ${data.totalOrders} delivered ${data.totalOrders === 1 ? "order" : "orders"} in ${year}.` : undefined}
      error={error}
      onRetry={() => void mutate()}
      isLoading={!data}
      action={
        <select aria-label="Year" value={year} onChange={(event) => setYear(Number(event.target.value))} className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base font-semibold text-zinc-200 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm">
          {[0, 1, 2, 3].map((ago) => <option key={ago} value={thisYear - ago}>{thisYear - ago}</option>)}
        </select>
      }
    >
      {data?.totalOrders ? (
        <div className="h-72 p-4 sm:p-5 xl:h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.chartData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#27272a" vertical={false} />
              <XAxis dataKey="label" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} width={44} tickFormatter={(value: number) => shortNumber.format(value)} />
              <Tooltip cursor={{ fill: "#27272a" }} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} labelStyle={{ color: "#a1a1aa", fontSize: 12 }} itemStyle={{ color: "#ffffff" }} formatter={(value) => [formatMoney(Number(value ?? 0)), "Sales"]} />
              <Bar dataKey="revenue" fill="#34d399" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          <table className="sr-only">
            <caption>Sales in {year}, month by month</caption>
            <thead><tr><th scope="col">Month</th><th scope="col">Sales</th><th scope="col">Delivered orders</th></tr></thead>
            <tbody>{data.chartData.map((month) => <tr key={month.label}><td>{month.label}</td><td>{formatMoney(month.revenue)}</td><td>{month.orders}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <Nothing>No delivered orders in {year}.</Nothing>}
    </Panel>
  );
}
