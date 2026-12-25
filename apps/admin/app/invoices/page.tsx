"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import type { InvoiceListResponse, InvoicePaymentStatus, InvoiceStatus, InvoiceSummaryResponse } from "./types";

const invoiceStatusOptions: InvoiceStatus[] = ["draft", "issued", "sent", "paid", "partially_paid", "overdue", "cancelled", "refunded", "void"];
const paymentStatusOptions: InvoicePaymentStatus[] = ["unpaid", "pending", "paid", "partially_paid", "refunded", "failed", "cancelled"];

const statusStyles: Record<string, string> = {
  draft: "border-zinc-700 bg-zinc-800 text-zinc-300",
  issued: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  sent: "border-indigo-500/50 bg-indigo-500/10 text-indigo-400",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  partially_paid: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  overdue: "border-red-500/50 bg-red-500/10 text-red-400",
  cancelled: "border-rose-500/50 bg-rose-500/10 text-rose-400",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-400",
  void: "border-zinc-700 bg-zinc-800 text-zinc-300",
  unpaid: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  pending: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  failed: "border-red-500/50 bg-red-500/10 text-red-400"
};

const fallbackBadgeStyle = "border-zinc-700 bg-zinc-800 text-zinc-300";
const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;

export default function InvoicesPage() {
  const { formatMoney } = useMoney();
  const [invoices, setInvoices] = useState<InvoiceListResponse["invoices"]>([]);
  const [summary, setSummary] = useState<InvoiceSummaryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (invoiceStatus) params.set("invoiceStatus", invoiceStatus);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    return params.toString();
  }, [page, search, invoiceStatus, paymentStatus]);

  const loadInvoices = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        apiFetch<InvoiceListResponse>(`/api/invoices?${query}`),
        apiFetch<InvoiceSummaryResponse>("/api/invoices/summary")
      ]);
      setInvoices(listResponse.data?.invoices ?? []);
      setTotalPages(listResponse.data?.pagination.totalPages || 1);
      setSummary(summaryResponse.data?.summary ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load invoices");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadInvoices();
  }, [query]);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Invoices</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Invoice Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Track billing records, payment state, due amounts, and invoice lifecycle.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Invoices" value={String(summary?.totalInvoices ?? 0)} />
            <SummaryCard label="Total amount" value={formatMoney(summary?.totalAmount ?? 0)} />
            <SummaryCard label="Paid" value={formatMoney(summary?.totalPaid ?? 0)} />
            <SummaryCard label="Due" value={formatMoney(summary?.totalDue ?? 0)} />
          </section>

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 md:grid-cols-[1fr_190px_190px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search invoice, customer, reference"
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <select
                value={invoiceStatus}
                onChange={(event) => {
                  setInvoiceStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All invoice statuses</option>
                {invoiceStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
              <select
                value={paymentStatus}
                onChange={(event) => {
                  setPaymentStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All payment statuses</option>
                {paymentStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            {error ? <div className="m-4 rounded-2xl border border-red-900/50 bg-red-950/50 px-3 py-2 text-sm font-medium text-red-400">{error}</div> : null}

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                  <tr>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Invoice</th>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Customer</th>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Invoice status</th>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Payment</th>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Total</th>
                    <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Due</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-20 text-center text-zinc-400" colSpan={7}>
                        Loading invoices...
                      </td>
                    </tr>
                  ) : invoices.length ? (
                    invoices.map((invoice) => (
                      <tr key={invoice._id} className="transition hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <p className="font-semibold text-white">{invoice.invoiceNumber}</p>
                          <p className="mt-1 text-zinc-500">{invoice.paymentReference || "No payment reference"}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <p className="font-semibold text-white">{invoice.customerName}</p>
                          <p className="mt-1 text-zinc-500">{invoice.customerEmail}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${badgeClass(invoice.invoiceStatus)}`}>
                            {formatLabel(invoice.invoiceStatus)}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${badgeClass(invoice.paymentStatus)}`}>
                            {formatLabel(invoice.paymentStatus)}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4 font-semibold text-white">{formatMoney(invoice.grandTotal, invoice.currency)}</td>
                        <td className="border-r border-zinc-800 px-4 py-4 font-medium text-zinc-300">{formatMoney(invoice.amountDue, invoice.currency)}</td>
                        <td className="px-4 py-4">
                          <Link href={`/invoices/${invoice._id}`} className="inline-flex rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-20 text-center text-zinc-400" colSpan={7}>
                        No invoices found. To make one, open an order and choose Print invoice.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-zinc-400">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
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

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}
