"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { useAdminToast } from "../../../components/AdminToast";
import { AuthGuard } from "../../../components/AuthGuard";
import { apiFetch } from "../../../lib/api";
import { beginImpersonation } from "../../../lib/auth";
import type {
  ImpersonateResponse,
  ResetPasswordResponse,
  StaffTier,
  StoreAdminResponse,
  StoreOverviewAdmin,
  StoreOverviewResponse
} from "../../types";
import { ask, type Question } from "../../../components/AskWindow";

const formatMoney = (value: number) => `Rs ${new Intl.NumberFormat("en-PK").format(value)}`;

const formatUsage = ({ used, limit }: { used: number; limit: number | null }) =>
  limit === null ? `${used} · Unlimited` : `${used} / ${limit}`;

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-PK", { year: "numeric", month: "short", day: "numeric" })
    : "Never";

const staffTierOptions: Array<{ value: StaffTier; label: string; description: string }> = [
  { value: "owner", label: "Owner", description: "Full access, including billing and staff" },
  { value: "manager", label: "Manager", description: "Runs day-to-day operations" },
  { value: "staff", label: "Staff", description: "Order fulfillment and customer support" },
  { value: "viewer", label: "Viewer", description: "Read-only" }
];

const staffTierLabel = (tier: StaffTier | null) => staffTierOptions.find((option) => option.value === tier)?.label ?? "—";

const emptyAdminForm: { name: string; email: string; password: string; staffTier: StaffTier } = {
  name: "",
  email: "",
  password: "",
  staffTier: "owner"
};

export default function PlatformStoreDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const storeId = params.id;

  const [data, setData] = useState<StoreOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [nameDraft, setNameDraft] = useState("");
  const [planDraft, setPlanDraft] = useState<"free" | "starter" | "pro">("free");
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [resettingAdminId, setResettingAdminId] = useState("");
  const [resetResult, setResetResult] = useState<{ email: string; password: string; emailed: boolean } | null>(null);
  const [adminForm, setAdminForm] = useState(emptyAdminForm);
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [newAdminCredentials, setNewAdminCredentials] = useState<{ email: string; password: string; emailed: boolean } | null>(null);
  const [confirmSlugInput, setConfirmSlugInput] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [impersonatingAdminId, setImpersonatingAdminId] = useState("");

  const load = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch<StoreOverviewResponse>(`/api/stores/${storeId}`);
      if (response.data) {
        setData(response.data);
        setNameDraft(response.data.store.name);
        setPlanDraft(response.data.store.plan);
      }
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : "Unable to load store");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [storeId]);

  const saveDetails = async () => {
    setIsSavingDetails(true);
    try {
      await apiFetch(`/api/stores/${storeId}`, {
        method: "PATCH",
        body: JSON.stringify({ name: nameDraft, plan: planDraft })
      });
      toast.success("Store details saved.");
      await load();
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Unable to save store");
    } finally {
      setIsSavingDetails(false);
    }
  };

  const changeStatus = async (nextStatus: "active" | "suspended", question: Question, successMessage: string) => {
    if (!(await ask(question))) return;

    setIsChangingStatus(true);
    try {
      await apiFetch(`/api/stores/${storeId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      toast.success(successMessage);
      await load();
    } catch (statusError) {
      toast.error(statusError instanceof Error ? statusError.message : "Unable to update store status");
    } finally {
      setIsChangingStatus(false);
    }
  };

  const activateStore = () => {
    if (!data) return;
    void changeStatus(
      "active",
      { title: `Activate "${data.store.name}"?`, text: "Its admins can sign in and its store opens to shoppers at once.", yes: "Activate" },
      "Store activated."
    );
  };

  const toggleStatus = () => {
    if (!data) return;
    const nextStatus = data.store.status === "active" ? "suspended" : "active";
    void changeStatus(
      nextStatus,
      nextStatus === "suspended"
        ? { title: `Suspend "${data.store.name}"?`, text: "Its store closes and all its admins are signed out. Nobody can sign in until you reactivate it. Nothing is deleted.", yes: "Suspend", danger: true }
        : { title: `Reactivate "${data.store.name}"?`, text: "Its admins can sign in again and its store opens to shoppers at once.", yes: "Reactivate" },
      nextStatus === "suspended" ? "Store suspended." : "Store reactivated."
    );
  };

  const resetPassword = async (admin: StoreOverviewAdmin) => {
    if (!(await ask({ title: "Reset this password?", text: `The password of ${admin.email} stops working at once, and you see a new one to give them.`, yes: "Reset password", danger: true }))) return;

    setResettingAdminId(admin._id);
    try {
      const response = await apiFetch<ResetPasswordResponse>(
        `/api/stores/${storeId}/admins/${admin._id}/reset-password`,
        { method: "PATCH" }
      );
      if (response.data) {
        setResetResult({ email: admin.email, password: response.data.newPassword, emailed: response.data.emailed });
        toast.success(`Password reset for ${admin.email}.`);
      }
    } catch (resetError) {
      toast.error(resetError instanceof Error ? resetError.message : "Unable to reset password");
    } finally {
      setResettingAdminId("");
    }
  };

  const impersonate = async (admin: StoreOverviewAdmin) => {
    if (!data) return;
    if (!(await ask({ title: `Open "${data.store.name}" as its admin?`, text: `You are signed in as ${admin.email} for up to 30 minutes. This is written in the log.`, yes: "Open store" }))) return;

    setImpersonatingAdminId(admin._id);
    try {
      const response = await apiFetch<ImpersonateResponse>(`/api/stores/${storeId}/impersonate`, {
        method: "POST",
        body: JSON.stringify({ adminId: admin._id })
      });
      if (response.data) {
        beginImpersonation(response.data.token, {
          id: response.data.admin.id,
          name: admin.name,
          email: response.data.admin.email,
          role: response.data.admin.role,
          isActive: true
        });
        router.push("/dashboard");
      }
    } catch (impersonateError) {
      toast.error(impersonateError instanceof Error ? impersonateError.message : "Unable to start impersonation");
    } finally {
      setImpersonatingAdminId("");
    }
  };

  const addAdmin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!adminForm.name.trim() || !adminForm.email.trim() || adminForm.password.length < 8) {
      toast.error("Name, email, and an 8+ character password are required.");
      return;
    }

    setIsAddingAdmin(true);
    try {
      const response = await apiFetch<StoreAdminResponse>(`/api/stores/${storeId}/admins`, {
        method: "POST",
        body: JSON.stringify(adminForm)
      });
      setNewAdminCredentials({ email: adminForm.email, password: adminForm.password, emailed: response.data?.emailed ?? false });
      setAdminForm(emptyAdminForm);
      toast.success("Admin added.");
      await load();
    } catch (addError) {
      toast.error(addError instanceof Error ? addError.message : "Unable to add admin");
    } finally {
      setIsAddingAdmin(false);
    }
  };

  const deleteStore = async () => {
    if (!data) return;

    setIsDeleting(true);
    try {
      await apiFetch(`/api/stores/${storeId}`, {
        method: "DELETE",
        body: JSON.stringify({ confirmSlug: confirmSlugInput })
      });
      toast.success(`"${data.store.name}" was deleted.`);
      router.replace("/platform/stores");
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Unable to delete store");
      setIsDeleting(false);
    }
  };

  if (isLoading || !data) {
    return (
      <AuthGuard>
        <AdminLayout>
          <div className="mx-auto w-full max-w-[1400px] px-4 py-10 text-center text-zinc-400 sm:px-6">
            {isLoading ? "Loading store..." : "Store not found."}
          </div>
        </AdminLayout>
      </AuthGuard>
    );
  }

  const { store, overview, admins, planUsage } = data;
  const isNearProductLimit =
    planUsage.products.limit !== null && planUsage.products.used >= planUsage.products.limit;
  const isNearStaffLimit =
    planUsage.staffAccounts.limit !== null && planUsage.staffAccounts.used >= planUsage.staffAccounts.limit;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Link href="/platform/stores" className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400 hover:text-emerald-300">
                &larr; All Stores
              </Link>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {store.name}
              </h1>
              <p className="mt-1 font-admin-mono text-sm text-zinc-500">{store.slug}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/platform/audit-log?storeId=${store._id}`}
                className="inline-flex h-10 items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-white hover:bg-zinc-800"
              >
                View activity
              </Link>
              <span
                className={`inline-flex w-fit rounded-full border px-4 py-2 text-xs font-semibold uppercase ${
                  store.status === "active"
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                    : store.status === "pending"
                      ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                      : "border-red-500/50 bg-red-500/10 text-red-400"
                }`}
              >
                {store.status}
              </span>
            </div>
          </section>

          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-4">
            <StatCard label="Total orders" value={String(overview.orderSummary.totalOrders)} />
            <StatCard label="Delivered revenue" value={formatMoney(overview.orderSummary.deliveredRevenue)} />
            <StatCard label="Open order value" value={formatMoney(overview.orderSummary.openOrderValue)} />
            <StatCard
              label={`Products (${planUsage.plan} plan)`}
              value={formatUsage(planUsage.products)}
              warn={isNearProductLimit}
            />
            <StatCard label="Customers" value={String(overview.customerCount)} />
            <StatCard
              label={`Staff accounts (${planUsage.plan} plan)`}
              value={formatUsage(planUsage.staffAccounts)}
              warn={isNearStaffLimit}
            />
          </section>
          {isNearProductLimit || isNearStaffLimit ? (
            <p className="-mt-4 text-xs font-semibold text-amber-300">
              This store has reached its {store.plan} plan limit
              {isNearProductLimit && isNearStaffLimit ? " for products and staff accounts" : isNearProductLimit ? " for products" : " for staff accounts"}.
              Raise the plan above to allow more.
            </p>
          ) : null}

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
              <h2 className="font-admin-heading text-xl font-semibold text-white">Store Details</h2>
              <div className="mt-5 space-y-4">
                <Field label="Store Name" value={nameDraft} onChange={setNameDraft} />
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-zinc-300">Plan</span>
                  <select
                    value={planDraft}
                    onChange={(event) => setPlanDraft(event.target.value as typeof planDraft)}
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="free">Free</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                  </select>
                </label>
                <button
                  type="button"
                  disabled={isSavingDetails}
                  onClick={() => void saveDetails()}
                  className="h-11 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500"
                >
                  {isSavingDetails ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
              <h2 className="font-admin-heading text-xl font-semibold text-white">Access Control</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {store.status === "active"
                  ? "This store is live. Its admins can log in and its storefront is reachable."
                  : store.status === "pending"
                    ? "This store is pending review. Its admins can't sign in and its storefront won't resolve until you activate it."
                    : "This store is suspended. Its admins are signed out and cannot log in until it's reactivated."}
              </p>
              {store.status === "pending" ? (
                <button
                  type="button"
                  disabled={isChangingStatus}
                  onClick={() => activateStore()}
                  className="mt-5 h-11 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {isChangingStatus ? "Working..." : "Activate Store"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isChangingStatus}
                  onClick={() => toggleStatus()}
                  className={`mt-5 h-11 w-full rounded-xl px-5 text-sm font-semibold transition disabled:opacity-50 ${
                    store.status === "active"
                      ? "border border-red-500/50 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                      : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                  }`}
                >
                  {isChangingStatus ? "Working..." : store.status === "active" ? "Suspend Store" : "Reactivate Store"}
                </button>
              )}

              <div className="mt-6 rounded-2xl border border-red-900/50 bg-red-950/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-300">Danger zone</p>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Deletes this store record permanently. Its catalog, orders, and customer accounts are not
                  removed automatically, but become unreachable since the store can no longer resolve. Type
                  the slug <span className="font-admin-mono text-zinc-200">{store.slug}</span> to confirm.
                </p>
                <input
                  value={confirmSlugInput}
                  onChange={(event) => setConfirmSlugInput(event.target.value)}
                  placeholder={store.slug}
                  className="mt-3 h-11 w-full rounded-xl border border-red-900/60 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                />
                <button
                  type="button"
                  disabled={confirmSlugInput !== store.slug || isDeleting}
                  onClick={() => void deleteStore()}
                  className="mt-3 h-11 w-full rounded-xl border border-red-500/60 bg-red-500/10 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isDeleting ? "Deleting..." : "Delete Store"}
                </button>
              </div>
            </div>
          </section>

          {resetResult ? (
            <CredentialBanner
              title="Password reset"
              email={resetResult.email}
              password={resetResult.password}
              emailed={resetResult.emailed}
              onDismiss={() => setResetResult(null)}
            />
          ) : null}
          {newAdminCredentials ? (
            <CredentialBanner
              title="Admin added"
              email={newAdminCredentials.email}
              password={newAdminCredentials.password}
              emailed={newAdminCredentials.emailed}
              onDismiss={() => setNewAdminCredentials(null)}
            />
          ) : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
              <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Store Admins</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[840px] border-collapse text-sm">
                <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
                  <tr className="border-b-2 border-zinc-700">
                    <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Admin</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Tier</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
                    <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Last Login</th>
                    <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {admins.length > 0 ? (
                    admins.map((admin) => (
                      <tr key={admin._id} className="transition hover:bg-zinc-900/70">
                        <td className="border-r border-zinc-800 px-5 py-5">
                          <p className="font-semibold text-white">{admin.name}</p>
                          <p className="mt-1 text-xs text-zinc-500">{admin.email}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center text-zinc-300">{staffTierLabel(admin.staffTier)}</td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center">
                          <span
                            className={`inline-flex rounded-full border px-3 py-2 text-[11px] font-semibold uppercase ${
                              admin.isActive
                                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                                : "border-zinc-700 bg-zinc-900 text-zinc-400"
                            }`}
                          >
                            {admin.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="border-r border-zinc-800 px-5 py-5 text-center text-zinc-400">
                          {formatDate(admin.lastLoginAt)}
                        </td>
                        <td className="px-5 py-5">
                          <div className="flex flex-wrap justify-center gap-2">
                            <button
                              type="button"
                              disabled={!admin.isActive || store.status !== "active" || impersonatingAdminId === admin._id}
                              onClick={() => void impersonate(admin)}
                              title={store.status !== "active" ? "Only an active store can be viewed this way" : undefined}
                              className="inline-flex h-10 items-center rounded-xl border border-emerald-600/50 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-300 transition hover:border-emerald-400 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {impersonatingAdminId === admin._id ? "Opening..." : "View as Admin"}
                            </button>
                            <button
                              type="button"
                              disabled={resettingAdminId === admin._id}
                              onClick={() => void resetPassword(admin)}
                              className="inline-flex h-10 items-center rounded-xl border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800 disabled:opacity-50"
                            >
                              {resettingAdminId === admin._id ? "Resetting..." : "Reset Password"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-8 py-16 text-center text-zinc-400">
                        No admins yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6">
            <h2 className="font-admin-heading text-xl font-semibold text-white">Add Another Admin</h2>
            <form className="mt-5 grid gap-4 lg:grid-cols-5" onSubmit={addAdmin}>
              <Field label="Name" value={adminForm.name} onChange={(value) => setAdminForm((f) => ({ ...f, name: value }))} />
              <Field
                label="Email"
                value={adminForm.email}
                onChange={(value) => setAdminForm((f) => ({ ...f, email: value }))}
                type="email"
              />
              <Field
                label="Password"
                value={adminForm.password}
                onChange={(value) => setAdminForm((f) => ({ ...f, password: value }))}
                type="password"
              />
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-zinc-300">Permission tier</span>
                <select
                  value={adminForm.staffTier}
                  onChange={(event) => setAdminForm((f) => ({ ...f, staffTier: event.target.value as StaffTier }))}
                  className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                >
                  {staffTierOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label} — {option.description}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isAddingAdmin}
                  className="h-12 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500"
                >
                  {isAddingAdmin ? "Adding..." : "Add Admin"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function StatCard({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <article
      className={`rounded-2xl border p-5 shadow-xl transition sm:p-6 ${
        warn ? "border-amber-500/50 bg-amber-500/5 hover:border-amber-400/60" : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
      }`}
    >
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className={`mt-3 text-2xl font-semibold tracking-tight ${warn ? "text-amber-300" : "text-white"}`}>{value}</p>
    </article>
  );
}

function Field({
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

function CredentialBanner({
  title,
  email,
  password,
  emailed,
  onDismiss
}: {
  title: string;
  email: string;
  password: string;
  emailed: boolean;
  onDismiss: () => void;
}) {
  return (
    <section className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5 sm:p-6">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-300">{title}</p>
      <p className="mt-3 text-sm text-zinc-300">Give these login details to the client &mdash; they won&apos;t be shown again:</p>
      <div className="mt-2 grid gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 font-admin-mono text-sm text-zinc-200 sm:grid-cols-2">
        <p>Email: {email}</p>
        <p>Password: {password}</p>
      </div>
      <p className="mt-3 text-xs font-semibold text-zinc-400">
        {emailed
          ? `Also emailed to ${email}.`
          : "Email delivery isn't configured (set SMTP_HOST/SMTP_PORT), so this wasn't emailed — copy it manually."}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300 hover:text-emerald-200"
      >
        Dismiss
      </button>
    </section>
  );
}
