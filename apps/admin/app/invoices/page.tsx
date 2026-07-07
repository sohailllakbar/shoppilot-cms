"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { InvoiceListResponse, InvoicePaymentStatus, InvoiceStatus, InvoiceSummaryResponse } from "./types";

const invoiceStatusOptions: InvoiceStatus[] = ["draft", "issued", "sent", "paid", "partially_paid", "overdue", "cancelled", "refunded", "void"];
const paymentStatusOptions: InvoicePaymentStatus[] = ["unpaid", "pending", "paid", "partially_paid", "refunded", "failed", "cancelled"];

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  issued: "bg-blue-50 text-blue-700 ring-blue-200",
  sent: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  partially_paid: "bg-amber-50 text-amber-700 ring-amber-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  refunded: "bg-violet-50 text-violet-700 ring-violet-200",
  void: "bg-slate-100 text-slate-700 ring-slate-200",
  unpaid: "bg-amber-50 text-amber-700 ring-amber-200",
  pending: "bg-blue-50 text-blue-700 ring-blue-200",
  failed: "bg-red-50 text-red-700 ring-red-200"
};

const fallbackBadgeStyle = "bg-slate-100 text-slate-700 ring-slate-200";
const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;

export default function InvoicesPage() {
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
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Invoices</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Invoice Management</h1>
              <p className="mt-1 text-sm text-slate-500">Track billing records, payment state, due amounts, and invoice lifecycle.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Invoices" value={String(summary?.totalInvoices ?? 0)} />
            <SummaryCard label="Total amount" value={formatMoney(summary?.totalAmount ?? 0)} />
            <SummaryCard label="Paid" value={formatMoney(summary?.totalPaid ?? 0)} />
            <SummaryCard label="Due" value={formatMoney(summary?.totalDue ?? 0)} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px_190px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search invoice, customer, reference"
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              />
              <select
                value={invoiceStatus}
                onChange={(event) => {
                  setInvoiceStatus(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All payment statuses</option>
                {paymentStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            {error ? <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</div> : null}

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Invoice status</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Due</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        Loading invoices...
                      </td>
                    </tr>
                  ) : invoices.length ? (
                    invoices.map((invoice) => (
                      <tr key={invoice._id} className="hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{invoice.invoiceNumber}</p>
                          <p className="mt-1 text-slate-500">{invoice.paymentReference || "No payment reference"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{invoice.customerName}</p>
                          <p className="mt-1 text-slate-500">{invoice.customerEmail}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(invoice.invoiceStatus)}`}>
                            {formatLabel(invoice.invoiceStatus)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(invoice.paymentStatus)}`}>
                            {formatLabel(invoice.paymentStatus)}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-950">{formatMoney(invoice.grandTotal, invoice.currency)}</td>
                        <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(invoice.amountDue, invoice.currency)}</td>
                        <td className="px-4 py-4">
                          <Link href={`/invoices/${invoice._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        No invoices found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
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
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}
