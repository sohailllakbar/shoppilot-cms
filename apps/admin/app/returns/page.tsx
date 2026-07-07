"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { ReturnRequestListResponse, ReturnRequestStatus, ReturnRequestSummaryResponse } from "./types";

const requestStatusOptions: ReturnRequestStatus[] = [
  "pending",
  "under_review",
  "approved",
  "rejected",
  "item_received",
  "refund_processing",
  "refunded",
  "completed",
  "cancelled",
  "closed"
];

const typeOptions = ["return", "refund", "exchange", "cancellation_refund", "damaged_item", "wrong_item", "missing_item", "partial_refund", "other"];

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  under_review: "bg-blue-50 text-blue-700 ring-blue-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  item_received: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  refund_processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  refunded: "bg-violet-50 text-violet-700 ring-violet-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  closed: "bg-slate-100 text-slate-700 ring-slate-200"
};

const fallbackBadgeStyle = "bg-slate-100 text-slate-700 ring-slate-200";
const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;

export default function ReturnsPage() {
  const [requests, setRequests] = useState<ReturnRequestListResponse["requests"]>([]);
  const [summary, setSummary] = useState<ReturnRequestSummaryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [requestStatus, setRequestStatus] = useState("");
  const [requestType, setRequestType] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (requestStatus) params.set("requestStatus", requestStatus);
    if (requestType) params.set("requestType", requestType);
    return params.toString();
  }, [page, search, requestStatus, requestType]);

  const loadReturns = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        apiFetch<ReturnRequestListResponse>(`/api/returns?${query}`),
        apiFetch<ReturnRequestSummaryResponse>("/api/returns/summary")
      ]);
      setRequests(listResponse.data?.requests ?? []);
      setTotalPages(listResponse.data?.pagination.totalPages || 1);
      setSummary(summaryResponse.data?.summary ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load return requests");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadReturns();
  }, [query]);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Returns</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Returns & Refunds</h1>
              <p className="mt-1 text-sm text-slate-500">Review return requests, approve claims, receive items, and record refunds.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Requests" value={String(summary?.totalRequests ?? 0)} />
            <SummaryCard label="Pending review" value={String((summary?.pendingRequests ?? 0) + (summary?.underReviewRequests ?? 0))} />
            <SummaryCard label="Approved" value={String(summary?.approvedRequests ?? 0)} />
            <SummaryCard label="Refunded" value={formatMoney(summary?.totalRefundedAmount ?? 0)} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px_190px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search request, customer, reason"
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              />
              <select
                value={requestStatus}
                onChange={(event) => {
                  setRequestStatus(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All statuses</option>
                {requestStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
              <select
                value={requestType}
                onChange={(event) => {
                  setRequestType(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
              >
                <option value="">All types</option>
                {typeOptions.map((type) => (
                  <option key={type} value={type}>
                    {formatLabel(type)}
                  </option>
                ))}
              </select>
            </div>

            {error ? <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</div> : null}

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Request</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Requested</th>
                    <th className="px-4 py-3 font-semibold">Refunded</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        Loading return requests...
                      </td>
                    </tr>
                  ) : requests.length ? (
                    requests.map((request) => (
                      <tr key={request._id} className="hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{request.requestNumber}</p>
                          <p className="mt-1 text-slate-500 capitalize">{formatLabel(request.reason)}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{request.customerName}</p>
                          <p className="mt-1 text-slate-500">{request.customerEmail}</p>
                        </td>
                        <td className="px-4 py-4 font-medium capitalize text-slate-700">{formatLabel(request.requestType)}</td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${badgeClass(request.requestStatus)}`}>
                            {formatLabel(request.requestStatus)}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-950">{formatMoney(request.requestedRefundAmount, request.currency)}</td>
                        <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(request.refundedAmount, request.currency)}</td>
                        <td className="px-4 py-4">
                          <Link href={`/returns/${request._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                        No return/refund requests found.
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
