"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { useAdminToast } from "../../components/AdminToast";
import { apiFetch } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { Customer, CustomerDetailResponse } from "../types";
import { ask } from "../../components/AskWindow";

type CustomerCollection<T> = Record<string, T[]>;


const tagsToText = (tags?: string[]) => (tags?.length ? tags.join(", ") : "");

const customerInitials = (customer: Customer) => {
  const name = customer.name?.trim() || customer.email?.trim() || "Customer";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

export default function CustomerDetailPage() {
  const { formatMoney } = useMoney();
  const toast = useAdminToast();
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
  const [error, setError] = useState("");
  const [relatedWarning, setRelatedWarning] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isStatusSaving, setIsStatusSaving] = useState(false);

  const loadCustomer = async () => {
    setIsLoading(true);
    setError("");
    setRelatedWarning("");

    try {
      const customerResponse = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`);
      const loadedCustomer = customerResponse.data?.customer ?? null;

      setCustomer(loadedCustomer);
      setPhone(loadedCustomer?.profile?.phone ?? "");
      setTags(tagsToText(loadedCustomer?.profile?.tags));
      setInternalNotes(loadedCustomer?.profile?.internalNotes ?? "");

      const [ordersResponse, invoicesResponse, returnsResponse, reviewsResponse] = await Promise.allSettled([
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/orders`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/invoices`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/returns`),
        apiFetch<CustomerCollection<unknown>>(`/api/customers/${customerId}/reviews`)
      ]);

      setOrders(ordersResponse.status === "fulfilled" ? ordersResponse.value.data?.orders ?? [] : []);
      setInvoices(invoicesResponse.status === "fulfilled" ? invoicesResponse.value.data?.invoices ?? [] : []);
      setReturns(returnsResponse.status === "fulfilled" ? returnsResponse.value.data?.requests ?? [] : []);
      setReviews(reviewsResponse.status === "fulfilled" ? reviewsResponse.value.data?.reviews ?? [] : []);

      if ([ordersResponse, invoicesResponse, returnsResponse, reviewsResponse].some((response) => response.status === "rejected")) {
        setRelatedWarning("Customer profile loaded, but some related records could not be loaded.");
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load customer");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomer();
  }, [customerId]);

  const hasUnsavedProfileChanges =
    Boolean(customer) &&
    (phone !== (customer?.profile?.phone ?? "") ||
      tags !== tagsToText(customer?.profile?.tags) ||
      internalNotes !== (customer?.profile?.internalNotes ?? ""));

  useEffect(() => {
    if (!hasUnsavedProfileChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedProfileChanges]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const normalizedTags = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}`, {
        method: "PATCH",
        body: JSON.stringify({
          phone: phone.trim(),
          tags: normalizedTags,
          internalNotes: internalNotes.trim()
        })
      });
      const updatedCustomer = response.data?.customer ?? null;

      setCustomer(updatedCustomer);
      setPhone(updatedCustomer?.profile?.phone ?? "");
      setTags(tagsToText(updatedCustomer?.profile?.tags));
      setInternalNotes(updatedCustomer?.profile?.internalNotes ?? "");
      toast.success("Customer profile updated successfully.");
    } catch (saveError) {
      const saveMessage = saveError instanceof Error ? saveError.message : "Unable to save customer";
      toast.error(saveMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (status: "active" | "blocked") => {
    if (status === "blocked" && !(await ask({ title: "Block this customer?", text: "They are signed out now and cannot sign in again. They can still order as a guest. You can unblock them at any time.", yes: "Block", danger: true }))) return;

    setError("");
    setIsStatusSaving(true);

    try {
      const response = await apiFetch<CustomerDetailResponse>(`/api/customers/${customerId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          reason: status === "blocked" ? "Blocked from admin panel." : "Activated from admin panel."
        })
      });

      setCustomer(response.data?.customer ?? null);
      toast.success(status === "blocked" ? "Customer has been blocked." : "Customer has been activated.");
    } catch (statusError) {
      const statusMessage = statusError instanceof Error ? statusError.message : "Unable to update customer status";
      toast.error(statusMessage);
    } finally {
      setIsStatusSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <Link href="/customers" className="text-sm font-semibold text-zinc-500 transition hover:text-emerald-400">
                  Back to customers
                </Link>
                <p className="font-admin-mono mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">CRM / Customer Detail</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {customer?.name || "Customer Details"}
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  {customer?.email ?? "Loading customer profile..."}
                </p>
              </div>

              {customer ? (
                <div className="grid gap-3 sm:flex sm:flex-wrap sm:justify-end">
                  <button
                    type="button"
                    onClick={() => updateStatus("active")}
                    disabled={customer.status === "active" || isStatusSaving}
                    className="h-11 rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isStatusSaving ? "Updating..." : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus("blocked")}
                    disabled={customer.status === "blocked" || isStatusSaving}
                    className="h-11 rounded-xl border border-red-500/50 bg-red-500/10 px-5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isStatusSaving ? "Updating..." : "Block"}
                  </button>
                </div>
              ) : null}
            </div>
          </section>

          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}
          {relatedWarning ? <div className="rounded-3xl border border-amber-900/50 bg-amber-950/50 p-5 text-sm font-semibold text-amber-400">{relatedWarning}</div> : null}

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">
              Loading customer profile...
            </div>
          ) : customer ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Total Orders" value={String(customer.stats?.totalOrders ?? 0)} />
                <InfoCard label="Total Spent" value={formatMoney(customer.stats?.totalSpent)} />
                <InfoCard label="Total Returns" value={String(customer.stats?.totalReturns ?? 0)} />
                <InfoCard label="Current Status" value={customer.status.toUpperCase()} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
                <form className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl" onSubmit={saveProfile}>
                  <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 sm:flex-row sm:items-center">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-lg font-bold text-emerald-300">
                      {customerInitials(customer)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Profile information</h2>
                      <p className="mt-1 text-sm text-zinc-400">Private notes and details visible only to the admin team.</p>
                    </div>
                  </div>

                  <div className="space-y-5 p-5 sm:p-6">
                    <Input label="Phone Number" value={phone} onChange={setPhone} />
                    <Input label="Tags (comma separated)" value={tags} onChange={setTags} placeholder="vip, repeat-buyer, wholesale" />
                    <Textarea label="Internal Notes" value={internalNotes} onChange={setInternalNotes} />

                    <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-zinc-500">Save profile notes without changing customer status.</p>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="h-11 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500 sm:w-auto"
                      >
                        {isSaving ? "Saving..." : "Save profile"}
                      </button>
                    </div>
                  </div>
                </form>

                <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                  <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                    <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Related records</h2>
                    <p className="mt-1 text-sm text-zinc-400">Quick activity counts connected to this customer.</p>
                  </div>
                  <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    <RecordCard label="Orders" count={orders.length} />
                    <RecordCard label="Invoices" count={invoices.length} />
                    <RecordCard label="Returns" count={returns.length} />
                    <RecordCard label="Reviews" count={reviews.length} />
                  </div>
                </section>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 truncate text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function RecordCard({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 transition hover:border-zinc-700">
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className="font-admin-mono mt-3 text-3xl font-semibold text-white">{count}</p>
    </div>
  );
}

function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={5}
        className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
