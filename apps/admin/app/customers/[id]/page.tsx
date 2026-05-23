"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { Customer, CustomerDetailResponse } from "../types";

type CustomerCollection<T> = Record<string, T[]>;

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<unknown[]>([]);
  const [invoices, setInvoices] = useState<unknown[]>([]);
  const [returns, setReturns] = useState<unknown[]>([]);
  const [reviews, setReviews] = useState<unknown[]>([]);
  const [phone, setPhone] = useState("");
  const [tags, setTags] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadCustomer = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [customerResponse, ordersResponse, invoicesResponse, returnsResponse, reviewsResponse] = await Promise.all([
        apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/orders`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/invoices`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/returns`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/reviews`)
      ]);
      const loadedCustomer = customerResponse.data?.customer ?? null;
      setCustomer(loadedCustomer);
      setPhone(loadedCustomer?.profile.phone ?? "");
      setTags(loadedCustomer?.profile.tags.join(", ") ?? "");
      setInternalNotes(loadedCustomer?.profile.internalNotes ?? "");
      setOrders(ordersResponse.data?.orders ?? []);
      setInvoices(invoicesResponse.data?.invoices ?? []);
      setReturns(returnsResponse.data?.requests ?? []);
      setReviews(reviewsResponse.data?.reviews ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load customer");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomer();
  }, [customerId]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`, {
        method: "PATCH",
        body: JSON.stringify({
          phone,
          tags: tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          internalNotes
        })
      });
      setCustomer(response.data?.customer ?? null);
      setMessage("Customer profile updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save customer");
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (status: "active" | "blocked") => {
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          reason: status === "blocked" ? "Blocked from admin customer screen." : "Activated from admin customer screen."
        })
      });
      setCustomer(response.data?.customer ?? null);
      setMessage(status === "blocked" ? "Customer blocked." : "Customer activated.");
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update customer status");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/customers" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to customers
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{customer?.name ?? "Customer detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{customer?.email ?? "Loading customer profile..."}</p>
            </div>
            {customer ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateStatus("active")}
                  disabled={customer.status === "active"}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Activate
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus("blocked")}
                  disabled={customer.status === "blocked"}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Block
                </button>
              </div>
            ) : null}
          </div>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading customer...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

          {customer ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-slate-500">Orders</p>
                  <p className="mt-3 text-3xl font-semibold text-slate-950">{customer.stats.totalOrders}</p>
                </article>
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-slate-500">Total spent</p>
                  <p className="mt-3 text-2xl font-semibold text-slate-950">{formatMoney(customer.stats.totalSpent)}</p>
                </article>
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-slate-500">Returns</p>
                  <p className="mt-3 text-3xl font-semibold text-slate-950">{customer.stats.totalReturns}</p>
                </article>
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-slate-500">Status</p>
                  <p className="mt-3 text-2xl font-semibold capitalize text-slate-950">{customer.status}</p>
                </article>
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveProfile}>
                  <h2 className="text-lg font-semibold text-slate-950">Profile notes</h2>
                  <div className="mt-5 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="phone">
                        Phone
                      </label>
                      <input
                        id="phone"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="tags">
                        Tags
                      </label>
                      <input
                        id="tags"
                        value={tags}
                        onChange={(event) => setTags(event.target.value)}
                        placeholder="vip, repeat-buyer"
                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="internalNotes">
                        Internal notes
                      </label>
                      <textarea
                        id="internalNotes"
                        value={internalNotes}
                        onChange={(event) => setInternalNotes(event.target.value)}
                        rows={5}
                        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="mt-5 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {isSaving ? "Saving..." : "Save profile"}
                  </button>
                </form>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-950">Related records</h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <RecordCard label="Orders" count={orders.length} />
                    <RecordCard label="Invoices" count={invoices.length} />
                    <RecordCard label="Returns" count={returns.length} />
                    <RecordCard label="Reviews" count={reviews.length} />
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function RecordCard({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{count}</p>
    </div>
  );
}
