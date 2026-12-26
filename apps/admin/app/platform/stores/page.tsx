"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type {
  PlatformOverviewResponse,
  Store,
  StoreAdminResponse,
  StoreDetailResponse,
  StoreListResponse
} from "../types";

const formatMoney = (value: number) => `Rs ${new Intl.NumberFormat("en-PK").format(value)}`;

const statusFilters = ["all", "active", "pending", "suspended"] as const;
type StatusFilter = (typeof statusFilters)[number];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const emptyForm = {
  storeName: "",
  slug: "",
  plan: "free" as const,
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  activateImmediately: true
};

type StoreForm = typeof emptyForm;

type CreatedCredentials = {
  storeName: string;
  slug: string;
  adminEmail: string;
  adminPassword: string;
  isPending: boolean;
  emailed: boolean;
};

export default function PlatformStoresPage() {
  const toast = useAdminToast();
  const [stores, setStores] = useState<Store[]>([]);
  const [totalStores, setTotalStores] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<StoreForm>(emptyForm);
  const [lastCreated, setLastCreated] = useState<CreatedCredentials | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [overview, setOverview] = useState<PlatformOverviewResponse | null>(null);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);

  const activeStores = useMemo(() => stores.filter((store) => store.status === "active").length, [stores]);
  const pendingStores = useMemo(() => stores.filter((store) => store.status === "pending").length, [stores]);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    return params.toString();
  }, [page, search, statusFilter]);

  const loadStores = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch<StoreListResponse>(`/api/stores?${query}`);
      setStores(response.data?.items ?? []);
      setTotalStores(response.data?.pagination.total ?? 0);
      setTotalPages(response.data?.pagination.totalPages || 1);
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : "Unable to load stores");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStores();
  }, [query]);

  useEffect(() => {
    const loadOverview = async () => {
      setIsLoadingOverview(true);
      try {
        const response = await apiFetch<PlatformOverviewResponse>("/api/stores/overview");
        setOverview(response.data ?? null);
      } catch (overviewError) {
        toast.error(overviewError instanceof Error ? overviewError.message : "Unable to load business overview");
      } finally {
        setIsLoadingOverview(false);
      }
    };
    void loadOverview();
  }, []);

  const updateForm = (field: keyof StoreForm, value: string) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "storeName" && !current.slug) {
        next.slug = slugify(value);
      }
      if (field === "slug") {
        next.slug = slugify(value);
      }
      return next;
    });
  };

  const createStore = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.storeName.trim() || !form.slug.trim()) {
      toast.error("Store name and slug are required.");
      return;
    }
    if (!form.adminName.trim() || !form.adminEmail.trim() || form.adminPassword.length < 8) {
      toast.error("Admin name, email, and an 8+ character password are required.");
      return;
    }

    setIsCreating(true);
    try {
      const storeResponse = await apiFetch<StoreDetailResponse>("/api/stores", {
        method: "POST",
        body: JSON.stringify({
          name: form.storeName,
          slug: form.slug,
          plan: form.plan,
          activateImmediately: form.activateImmediately
        })
      });
      const store = storeResponse.data?.store;
      if (!store) throw new Error("Store creation did not return a store");

      const adminResponse = await apiFetch<StoreAdminResponse>(`/api/stores/${store._id}/admins`, {
        method: "POST",
        body: JSON.stringify({
          name: form.adminName,
          email: form.adminEmail,
          password: form.adminPassword
        })
      });

      setLastCreated({
        storeName: store.name,
        slug: store.slug,
        adminEmail: form.adminEmail,
        adminPassword: form.adminPassword,
        isPending: store.status === "pending",
        emailed: adminResponse.data?.emailed ?? false
      });
      setForm(emptyForm);
      toast.success(
        store.status === "pending"
          ? `Store "${store.name}" was created as pending. Activate it from the store page when it's ready to go live.`
          : `Store "${store.name}" and its admin login were created.`
      );
      await loadStores();
    } catch (createError) {
      toast.error(createError instanceof Error ? createError.message : "Unable to create store");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
              Platform
            </p>
            <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Client Stores
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
              Create a store for a new client and provision their first admin login. Every store&apos;s
              data, catalog, orders, and revenue are fully isolated from every other store.
            </p>
          </section>

          <section>
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
              Across every store
            </p>
            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
              <SummaryCard
                label="Delivered revenue"
                value={isLoadingOverview ? "..." : formatMoney(overview?.orderSummary.deliveredRevenue ?? 0)}
              />
              <SummaryCard label="Total orders" value={isLoadingOverview ? "..." : String(overview?.orderSummary.totalOrders ?? 0)} />
              <SummaryCard label="Products" value={isLoadingOverview ? "..." : String(overview?.productCount ?? 0)} />
              <SummaryCard label="Customers" value={isLoadingOverview ? "..." : String(overview?.customerCount ?? 0)} />
            </div>
          </section>

          {overview && overview.topStores.length > 0 ? (
            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
              <h2 className="font-admin-heading text-lg font-semibold text-white">Top stores by delivered revenue</h2>
              <div className="mt-4 divide-y divide-zinc-800">
                {overview.topStores.map((topStore, index) => (
                  <Link
                    key={topStore.storeId}
                    href={`/platform/stores/${topStore.storeId}`}
                    className="flex items-center justify-between gap-4 py-3 transition hover:opacity-80"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="font-admin-mono text-xs font-semibold text-zinc-600">{index + 1}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-white">{topStore.name}</span>
                        <span className="block truncate font-admin-mono text-xs text-zinc-500">{topStore.slug}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold text-emerald-400">{formatMoney(topStore.revenue)}</span>
                      <span className="block text-xs text-zinc-500">{topStore.orders} delivered order{topStore.orders === 1 ? "" : "s"}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total stores" value={String(totalStores)} />
            <SummaryCard label="Active" value={String(activeStores)} />
            <SummaryCard label="Pending" value={String(pendingStores)} />
          </section>

          {lastCreated ? (
            <section
              className={`rounded-3xl border p-5 sm:p-6 ${
                lastCreated.isPending ? "border-amber-500/40 bg-amber-500/10" : "border-emerald-500/40 bg-emerald-500/10"
              }`}
            >
              <p
                className={`text-sm font-semibold uppercase tracking-[0.16em] ${
                  lastCreated.isPending ? "text-amber-300" : "text-emerald-300"
                }`}
              >
                {lastCreated.isPending ? "Store created — pending activation" : "Store created"}
              </p>
              <p className="mt-2 text-white">
                <span className="font-semibold">{lastCreated.storeName}</span> ({lastCreated.slug})
              </p>
              <p className="mt-3 text-sm text-zinc-300">
                {lastCreated.isPending
                  ? "This store is pending — its admin can't sign in yet. Review it, then activate it from the store page before handing these details to the client:"
                  : "Give these login details to the client — they won't be shown again:"}
              </p>
              <div className="mt-2 grid gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 font-admin-mono text-sm text-zinc-200 sm:grid-cols-2">
                <p>Email: {lastCreated.adminEmail}</p>
                <p>Password: {lastCreated.adminPassword}</p>
              </div>
              <p className="mt-3 text-xs font-semibold text-zinc-400">
                {lastCreated.isPending
                  ? "No email sent — the store is pending, so it wasn't sent yet."
                  : lastCreated.emailed
                    ? `Also emailed to ${lastCreated.adminEmail}.`
                    : "Email delivery isn't configured (set SMTP_HOST/SMTP_PORT), so this wasn't emailed — copy it manually."}
              </p>
              <button
                type="button"
                onClick={() => setLastCreated(null)}
                className={`mt-4 text-xs font-semibold uppercase tracking-[0.16em] ${
                  lastCreated.isPending ? "text-amber-300 hover:text-amber-200" : "text-emerald-300 hover:text-emerald-200"
                }`}
              >
                Dismiss
              </button>
            </section>
          ) : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                All Stores
              </h2>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_auto]">
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name or slug..."
                  className="h-11 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                >
                  {statusFilters.map((value) => (
                    <option key={value} value={value}>
                      {value === "all" ? "All statuses" : value.charAt(0).toUpperCase() + value.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[720px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">
                      Store
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Plan
                    </th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">
                      Status
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-20 text-center text-zinc-400">
                        Loading stores...
                      </td>
                    </tr>
                  ) : stores.length > 0 ? (
                    stores.map((store) => (
                      <tr key={store._id} className="transition hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <Link href={`/platform/stores/${store._id}`} className="group">
                            <p className="font-semibold text-white group-hover:text-emerald-300">{store.name}{store.isDemo ? <span className="ml-2 rounded-full bg-sky-400/15 px-2 py-0.5 text-xs font-semibold text-sky-300">Demo</span> : null}</p>
                            <p className="mt-1 font-admin-mono text-xs text-zinc-500">{store.slug}</p>
                          </Link>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center capitalize text-zinc-300">
                          {store.plan}
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span
                            className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold uppercase ${
                              store.status === "active"
                                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                                : store.status === "pending"
                                  ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                                  : "border-red-500/50 bg-red-500/10 text-red-400"
                            }`}
                          >
                            {store.status}
                          </span>
                        </td>
                        <td className="px-5 py-5 text-center text-zinc-400">
                          {new Date(store.createdAt).toLocaleDateString("en-PK", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-8 py-24 text-center text-zinc-400">
                        No stores yet. Create the first one below.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-zinc-400">
                Page {page} of {totalPages} &mdash; {totalStores} store{totalStores === 1 ? "" : "s"}
              </p>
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

          <section
            id="create-store"
            className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6 xl:p-8"
          >
            <h2 className="font-admin-heading text-2xl font-semibold text-white sm:text-3xl">
              Create New Store
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
              Creates the store and its first admin login in one step. The client signs in at the admin
              app with the email/password shown afterward.
            </p>

            <form className="mt-8 space-y-8" onSubmit={createStore}>
              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Store
                </p>
                <div className="grid gap-6 lg:grid-cols-3">
                  <Input label="Store Name" value={form.storeName} onChange={(value) => updateForm("storeName", value)} />
                  <Input label="Slug (subdomain-safe)" value={form.slug} onChange={(value) => updateForm("slug", value)} />
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">Plan</span>
                    <select
                      value={form.plan}
                      onChange={(event) => updateForm("plan", event.target.value)}
                      className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="free">Free</option>
                      <option value="starter">Starter</option>
                      <option value="pro">Pro</option>
                    </select>
                  </label>
                </div>
                <label className="mt-5 flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <input
                    type="checkbox"
                    checked={form.activateImmediately}
                    onChange={(event) => setForm((current) => ({ ...current, activateImmediately: event.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-600 bg-zinc-950 text-emerald-500 focus:ring-emerald-500/40"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-zinc-200">Activate immediately</span>
                    <span className="mt-0.5 block text-xs leading-5 text-zinc-500">
                      Uncheck to create this store as <span className="font-admin-mono">pending</span> instead &mdash; its
                      admin can&apos;t sign in and its storefront won&apos;t resolve until you activate it from the store
                      page. Useful for reviewing a new client before they go live.
                    </span>
                  </span>
                </label>
              </div>

              <div>
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  First Admin Login
                </p>
                <div className="grid gap-6 lg:grid-cols-3">
                  <Input label="Admin Name" value={form.adminName} onChange={(value) => updateForm("adminName", value)} />
                  <Input label="Admin Email" value={form.adminEmail} onChange={(value) => updateForm("adminEmail", value)} type="email" />
                  <Input
                    label="Admin Password"
                    value={form.adminPassword}
                    onChange={(value) => updateForm("adminPassword", value)}
                    type="password"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="h-12 w-full rounded-xl bg-emerald-500 px-8 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500 sm:w-auto"
                >
                  {isCreating ? "Creating Store..." : "Create Store"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
