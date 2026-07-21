"use client";

import Link from "next/link";
import { ArrowLeft, CreditCard, Eye, RefreshCw, Search, ShieldCheck, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { PaymentListResponse, PaymentSummaryResponse, PaymentStatus } from "./types";

const statusOptions: PaymentStatus[] = ["pending", "authorized", "paid", "verified", "failed", "cancelled", "refunded", "partially_refunded"];

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  authorized: "border-sky-500/50 bg-sky-500/10 text-sky-300",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  verified: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  failed: "border-red-500/50 bg-red-500/10 text-red-400",
  cancelled: "border-zinc-600 bg-zinc-800 text-zinc-400",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-300",
  partially_refunded: "border-fuchsia-500/50 bg-fuchsia-500/10 text-fuchsia-300"
};

const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatStatus = (status: string) => status.replaceAll("_", " ");

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentListResponse["payments"]>([]);
  const [summary, setSummary] = useState<PaymentSummaryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (paymentMethod) params.set("paymentMethod", paymentMethod);
    return params.toString();
  }, [page, search, paymentStatus, paymentMethod]);

  const loadPayments = async () => {
    setIsLoading(true);
    setError("");

    try {
      const [listResponse, summaryResponse] = await Promise.all([
        apiFetch<PaymentListResponse>(`/api/payments?${query}`),
        apiFetch<PaymentSummaryResponse>("/api/payments/summary")
      ]);

      const listData = listResponse.data;
      const listSummary = listData?.summary;
      const globalSummary = summaryResponse.data?.summary ?? null;

      setPayments(listData?.payments ?? []);
      setTotalPages(listData?.pagination.totalPages || 1);
      setSummary(
        listSummary
          ? {
              totalPayments: listSummary.total,
              pendingPayments: listSummary.pending,
              paidPayments: listSummary.paid,
              failedPayments: listSummary.failed,
              refundedPayments: listSummary.refunded,
              totalAmount: listSummary.totalAmount,
              totalRefunded: listSummary.totalRefunded
            }
          : globalSummary
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load payments");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPayments();
  }, [query]);

  const hasFilters = Boolean(search.trim() || paymentStatus || paymentMethod);

  const clearFilters = () => {
    setSearch("");
    setPaymentStatus("");
    setPaymentMethod("");
    setPage(1);
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Finance</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Payment Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                Track COD, online, manual, failed, refunded, and verified transactions with a cleaner finance table.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadPayments()}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
              >
                <RefreshCw className="h-4 w-4" />
                Reload
              </button>
              <Link href="/dashboard" className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Link>
            </div>
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard icon={Wallet} label="Total amount" value={formatMoney(summary?.totalAmount ?? 0)} helper="All tracked payments" />
            <SummaryCard icon={ShieldCheck} label="Paid / verified" value={String(summary?.paidPayments ?? 0)} helper="Successful records" />
            <SummaryCard icon={CreditCard} label="Pending" value={String(summary?.pendingPayments ?? 0)} helper="Need follow-up" />
            <SummaryCard icon={RefreshCw} label="Refunded" value={formatMoney(summary?.totalRefunded ?? 0)} helper={`${summary?.refundedPayments ?? 0} refund records`} />
          </section>

          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">All Payments</h2>
                <p className="mt-1 text-sm text-zinc-400">Complete payment transaction records</p>
              </div>

              <div className="flex flex-wrap gap-3">
                {hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-11 items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800"
                  >
                    Clear Filters
                  </button>
                ) : null}
                <span className="inline-flex h-11 items-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 font-admin-mono text-sm font-semibold text-emerald-400">
                  {summary?.totalPayments ?? 0} Records
                </span>
              </div>
            </div>

            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(240px,1fr)_220px_190px]">
              <div className="relative min-w-0">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search transaction, customer, reference..."
                  className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <select
                value={paymentStatus}
                onChange={(event) => {
                  setPaymentStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All Statuses</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>

              <select
                value={paymentMethod}
                onChange={(event) => {
                  setPaymentMethod(event.target.value);
                  setPage(1);
                }}
                className="h-11 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All Methods</option>
                <option value="cod">COD</option>
                <option value="online">Online</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="wallet">Wallet</option>
                <option value="cash">Cash</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1100px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Transaction</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Customer</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Method</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Amount</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Refunded</th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800 text-center">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-20 text-center text-zinc-400">
                        Loading payments...
                      </td>
                    </tr>
                  ) : payments.length > 0 ? (
                    payments.map((payment) => (
                      <tr key={payment._id} className="group text-sm transition-all duration-200 hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5 text-left">
                          <div className="max-w-[260px] truncate font-semibold text-white" title={payment.transactionNumber}>
                            {payment.transactionNumber}
                          </div>
                          <div className="mt-1 max-w-[260px] truncate font-admin-mono text-xs text-zinc-500" title={payment.paymentReference || "No reference"}>
                            {payment.paymentReference || "No reference"}
                          </div>
                        </td>

                        <td className="border-r border-zinc-800 px-5 py-5 text-left">
                          <div className="max-w-[260px] truncate font-semibold text-white" title={payment.customerName}>
                            {payment.customerName || "Unknown customer"}
                          </div>
                          <div className="mt-1 max-w-[260px] truncate text-xs text-zinc-500" title={payment.customerEmail}>
                            {payment.customerEmail || "No email"}
                          </div>
                        </td>

                        <td className="border-r border-zinc-800 px-5 py-5">
                          <span className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold uppercase tracking-wide ${statusStyles[payment.paymentStatus] ?? "border-zinc-600 bg-zinc-800 text-zinc-400"}`}>
                            {formatStatus(payment.paymentStatus)}
                          </span>
                        </td>

                        <td className="border-r border-zinc-800 px-5 py-5">
                          <span className="inline-flex rounded-full border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-300">
                            {formatStatus(payment.paymentMethod)}
                          </span>
                        </td>

                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className="font-admin-mono text-[15px] font-semibold text-white">
                            {formatMoney(payment.amount, payment.currency)}
                          </div>
                        </td>

                        <td className="border-r border-zinc-800 px-5 py-5">
                          <div className={`font-admin-mono text-[15px] font-semibold ${payment.refundedAmount > 0 ? "text-violet-300" : "text-zinc-500"}`}>
                            {formatMoney(payment.refundedAmount, payment.currency)}
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <Link
                            href={`/payments/${payment._id}`}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-5 py-20 text-center">
                        <p className="text-sm font-semibold text-white">No payment transactions found.</p>
                        <p className="mt-1 text-sm text-zinc-500">Try clearing filters or searching with another keyword.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page <span className="font-admin-mono font-semibold text-white">{page}</span> of{" "}
                <span className="font-admin-mono font-semibold text-white">{totalPages}</span>
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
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

function SummaryCard({ icon: Icon, label, value, helper }: { icon: typeof Wallet; label: string; value: string; helper: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
          <p className="mt-3 truncate text-3xl font-semibold tracking-tight text-white">{value}</p>
          <p className="mt-2 text-xs leading-5 text-zinc-500">{helper}</p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}
