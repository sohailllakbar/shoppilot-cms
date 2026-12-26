"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { AuditLogAction, AuditLogEntry, AuditLogListResponse } from "../types";

const actionFilters: Array<{ value: "" | AuditLogAction; label: string }> = [
  { value: "", label: "All activity" },
  { value: "store.created", label: "Store created" },
  { value: "store.updated", label: "Store updated" },
  { value: "store.activated", label: "Store activated" },
  { value: "store.suspended", label: "Store suspended" },
  { value: "store.reactivated", label: "Store reactivated" },
  { value: "store.deleted", label: "Store deleted" },
  { value: "store.admin_created", label: "Admin created" },
  { value: "store.admin_updated", label: "Admin changed" },
  { value: "store.admin_password_reset", label: "Password reset" },
  { value: "store.impersonation_started", label: "Impersonation started" }
];

const actionLabel = (action: AuditLogAction) => actionFilters.find((item) => item.value === action)?.label ?? action;

const actionTone = (action: AuditLogAction) => {
  if (action === "store.deleted" || action === "store.suspended") return "border-red-500/50 bg-red-500/10 text-red-300";
  if (action === "store.impersonation_started") return "border-amber-500/50 bg-amber-500/10 text-amber-300";
  return "border-emerald-500/50 bg-emerald-500/10 text-emerald-300";
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-PK", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

const summarizeMetadata = (entry: AuditLogEntry) => {
  const entries = Object.entries(entry.metadata ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== "");
  if (!entries.length) return "—";
  return entries.map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`).join(" · ");
};

function PlatformAuditLogView() {
  const searchParams = useSearchParams();
  const toast = useAdminToast();
  const storeIdFilter = searchParams.get("storeId") ?? "";

  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<"" | AuditLogAction>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (storeIdFilter) params.set("storeId", storeIdFilter);
    if (actionFilter) params.set("action", actionFilter);
    return params.toString();
  }, [page, storeIdFilter, actionFilter]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const response = await apiFetch<AuditLogListResponse>(`/api/stores/audit-log?${query}`);
        setItems(response.data?.items ?? []);
        setTotalPages(response.data?.pagination.totalPages || 1);
        setTotal(response.data?.pagination.total ?? 0);
      } catch (loadError) {
        toast.error(loadError instanceof Error ? loadError.message : "Unable to load activity log");
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [query]);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Platform</p>
            <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Activity Log</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
              Every store lifecycle action taken from this console — who did it, when, and to which store.
            </p>
            {storeIdFilter ? (
              <p className="mt-3">
                <Link href="/platform/audit-log" className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400 hover:text-emerald-300">
                  &larr; Clear store filter
                </Link>
              </p>
            ) : null}
          </section>

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <p className="text-sm text-zinc-400">{total} {total === 1 ? "entry" : "entries"}</p>
              <select
                value={actionFilter}
                onChange={(event) => {
                  setActionFilter(event.target.value as "" | AuditLogAction);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                {actionFilters.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[900px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">When</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Action</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Actor</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Store</th>
                    <th className="px-5 py-4 text-left font-semibold text-zinc-200">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-20 text-center text-zinc-400">
                        Loading activity...
                      </td>
                    </tr>
                  ) : items.length > 0 ? (
                    items.map((entry) => (
                      <tr key={entry._id} className="transition hover:bg-zinc-900/70">
                        <td className="whitespace-nowrap border-r border-zinc-800 px-5 py-4 text-zinc-400">{formatDateTime(entry.createdAt)}</td>
                        <td className="border-r border-zinc-800 px-5 py-4">
                          <span className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase ${actionTone(entry.action)}`}>
                            {actionLabel(entry.action)}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-4 text-zinc-300">{entry.actorEmail}</td>
                        <td className="border-r border-zinc-800 px-5 py-4">
                          {entry.storeId ? (
                            <Link href={`/platform/stores/${entry.storeId}`} className="text-emerald-400 hover:text-emerald-300">
                              {entry.storeSlug ?? entry.storeId}
                            </Link>
                          ) : (
                            <span className="text-zinc-500">—</span>
                          )}
                        </td>
                        <td className="max-w-[420px] px-5 py-4 text-xs text-zinc-500">{summarizeMetadata(entry)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-8 py-24 text-center text-zinc-400">
                        No activity recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">Page {page} of {totalPages}</p>
              <div className="flex gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="h-10 rounded-xl border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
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

/**
 * `useSearchParams` opts a route out of static prerendering, and Next 15 turns
 * that into a hard build error unless the reading component sits behind a
 * Suspense boundary — which is why `next build` failed on this page while dev
 * mode was perfectly happy. The boundary lets the rest of the route prerender
 * and defers only the part that needs the query string.
 */
export default function PlatformAuditLogPage() {
  return (
    <Suspense
      fallback={
        <AuthGuard>
          <AdminLayout>
            <div className="px-4 py-10 text-sm text-zinc-500">Loading activity…</div>
          </AdminLayout>
        </AuthGuard>
      }
    >
      <PlatformAuditLogView />
    </Suspense>
  );
}
