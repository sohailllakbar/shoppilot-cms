"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { Customer, CustomerListResponse, CustomerSummaryResponse } from "./types";

const formatMoney = (value?: number | null) =>
  `PKR ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 }).format(Number.isFinite(value ?? 0) ? (value ?? 0) : 0)}`;

const customerInitials = (customer: Customer) => {
  const name = customer.name?.trim() || customer.email?.trim() || "Customer";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  blocked: "border-red-500/50 bg-red-500/10 text-red-400",
};

export default function CustomersPage() {
  const toast = useAdminToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [summary, setSummary] = useState<CustomerSummaryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tag, setTag] = useState("");
  const [appliedTag, setAppliedTag] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
    if (status) params.set("status", status);
    if (appliedTag.trim()) params.set("tag", appliedTag.trim());
    return params.toString();
  }, [page, appliedSearch, status, appliedTag]);

  const loadCustomers = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        apiFetch<CustomerListResponse>(`/api/customers?${query}`),
        apiFetch<CustomerSummaryResponse>("/api/customers/summary"),
      ]);
      setCustomers(listResponse.data?.customers ?? []);
      setTotalPages(Math.max(1, listResponse.data?.pagination.totalPages || 1));
      setSummary(summaryResponse.data?.summary ?? null);
    } catch (loadError) {
      const loadMessage =
        loadError instanceof Error ? loadError.message : "Unable to load customers";
      setError(loadMessage);
      toast.error(loadMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, [query]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedSearch(search.trim());
    setAppliedTag(tag.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setAppliedSearch("");
    setStatus("");
    setTag("");
    setAppliedTag("");
    setPage(1);
  };

  const averageCustomerValue =
    summary?.totalCustomers && summary.totalCustomers > 0
      ? (summary.totalRevenue ?? 0) / summary.totalCustomers
      : 0;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                CRM
              </p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Customer Management
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Manage customers, track activity, and monitor lifetime value.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              Back to Dashboard
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total Customers" value={String(summary?.totalCustomers ?? 0)} helper={`${summary?.newsletterSubscribers ?? 0} subscribed`} />
            <SummaryCard label="Active Customers" value={String(summary?.activeCustomers ?? 0)} helper={`${summary?.blockedCustomers ?? 0} blocked`} />
            <SummaryCard label="Average Customer Value" value={formatMoney(averageCustomerValue)} helper={`${summary?.totalOrders ?? 0} total orders`} />
            <SummaryCard label="Total Revenue" value={formatMoney(summary?.totalRevenue)} helper={`${summary?.totalReturnRequests ?? 0} returns / ${formatMoney(summary?.totalRefunded)} refunded`} />
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}

          {/* ==================== BEAUTIFUL CUSTOMERS TABLE ==================== */}
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            {/* Top Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                  All Customers
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Complete customer database and analytics
                </p>
              </div>
            </div>

            {/* Filters */}
            <form
              className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(240px,1fr)_180px_180px_110px_110px]"
              onSubmit={handleSearch}
            >
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
              <input
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Filter by tag..."
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Search
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900"
              >
                Clear
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="min-w-[1080px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">
                      Customer
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Status
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Orders
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-right font-semibold text-zinc-200">
                      Spent
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">
                      Tags
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        Loading customers...
                      </td>
                    </tr>
                  ) : customers.length > 0 ? (
                    customers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="group transition-all duration-200 hover:bg-zinc-900/70"
                      >
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-800 text-sm font-bold text-zinc-400">
                              {customerInitials(customer)}
                            </div>
                            <div className="min-w-0">
                              <p
                                className="max-w-[260px] truncate font-semibold text-white"
                                title={customer.name || "Unnamed Customer"}
                              >
                                {customer.name || "Unnamed Customer"}
                              </p>
                              <p
                                className="max-w-[260px] truncate text-xs text-zinc-500"
                                title={customer.email}
                              >
                                {customer.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span
                            className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold ${statusStyles[customer.status] || statusStyles.active}`}
                          >
                            {customer.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center font-semibold text-emerald-400">
                          {customer.stats?.totalOrders ?? 0}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-right font-semibold text-white">
                          {formatMoney(customer.stats?.totalSpent)}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="flex flex-wrap gap-2">
                            {customer.profile?.tags?.length ? (
                              customer.profile.tags.map((item, i) => (
                                <span
                                  key={i}
                                  className="inline-flex rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs text-zinc-300"
                                >
                                  {item}
                                </span>
                              ))
                            ) : (
                              <span className="text-zinc-500 text-sm">No tags</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-5 text-center">
                          <Link
                            href={`/customers/${customer.id}`}
                            className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">
                        No customers found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} - Showing {customers.length} of {summary?.totalCustomers ?? customers.length} customers
              </p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK THEME COMPONENTS ==================== */

function SummaryCard({ label, value, helper }: { label: string; value: string; helper?: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
      {helper ? <p className="mt-3 text-sm leading-5 text-zinc-500">{helper}</p> : null}
    </article>
  );
}
