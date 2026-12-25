"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type {
  AdminNotification,
  NotificationBulkResponse,
  NotificationCategory,
  NotificationDetailResponse,
  NotificationEntityType,
  NotificationListResponse,
  NotificationPriority,
  NotificationRecipientType,
  NotificationSummary,
  NotificationType
} from "./types";
import { ask } from "../components/AskWindow";

const typeOptions: NotificationType[] = ["info", "success", "warning", "error", "system"];
const categoryOptions: NotificationCategory[] = ["order", "payment", "product", "stock", "review", "contact", "newsletter", "coupon", "banner", "page", "settings", "user", "system", "other"];
const priorityOptions: NotificationPriority[] = ["low", "normal", "high", "urgent"];
const recipientTypes: NotificationRecipientType[] = ["all_admins", "role_based", "specific_user"];
const entityTypes: NotificationEntityType[] = ["order", "product", "review", "contact_message", "newsletter_subscriber", "coupon", "banner", "page", "user", "category", "system", "other"];
const sortOptions = ["createdAt", "updatedAt", "title", "priority"] as const;
const sortDirections = ["asc", "desc"] as const;

const emptySummary: NotificationSummary = { total: 0, unread: 0, read: 0, urgent: 0, high: 0 };
const emptyForm = {
  title: "",
  message: "",
  type: "info" as NotificationType,
  category: "system" as NotificationCategory,
  priority: "normal" as NotificationPriority,
  recipientType: "all_admins" as NotificationRecipientType,
  recipient: "",
  roles: "",
  actionUrl: "",
  actionLabel: "",
  entityType: "",
  entityId: "",
  metadata: "{}",
  expiresAt: ""
};

type NotificationForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const priorityStyles: Record<NotificationPriority, string> = {
  low: "border-zinc-700 bg-zinc-800 text-zinc-300",
  normal: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  high: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  urgent: "border-red-500/40 bg-red-500/10 text-red-300"
};
const typeStyles: Record<NotificationType, string> = {
  info: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  success: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  warning: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  error: "border-red-500/50 bg-red-500/10 text-red-400",
  system: "border-zinc-700 bg-zinc-800 text-zinc-300"
};

const splitList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string | null) => {
  if (!value) return "No expiry";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const toDateTimeInput = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const relationName = (value: AdminNotification["recipient"]) => (typeof value === "string" ? value : value?.name || value?.email || value?._id || "None");
const relationId = (value: AdminNotification["recipient"]) => (typeof value === "string" ? value : value?._id ?? "");

const formFromNotification = (notification: AdminNotification): NotificationForm => ({
  title: notification.title,
  message: notification.message,
  type: notification.type,
  category: notification.category,
  priority: notification.priority,
  recipientType: notification.recipientType,
  recipient: relationId(notification.recipient),
  roles: notification.roles.join(", "),
  actionUrl: notification.actionUrl,
  actionLabel: notification.actionLabel,
  entityType: notification.entityType ?? "",
  entityId: notification.entityId ?? "",
  metadata: JSON.stringify(notification.metadata ?? {}, null, 2),
  expiresAt: toDateTimeInput(notification.expiresAt)
});

const payloadFromForm = (form: NotificationForm) => ({
  title: form.title.trim(),
  message: form.message.trim(),
  type: form.type,
  category: form.category,
  priority: form.priority,
  recipientType: form.recipientType,
  recipient: form.recipientType === "specific_user" ? form.recipient || null : null,
  roles: form.recipientType === "role_based" ? splitList(form.roles) : [],
  actionUrl: form.actionUrl.trim(),
  actionLabel: form.actionLabel.trim(),
  entityType: form.entityType ? (form.entityType as NotificationEntityType) : null,
  entityId: form.entityId.trim() || null,
  metadata: JSON.parse(form.metadata || "{}") as Record<string, unknown>,
  expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null
});

const validateForm = (form: NotificationForm) => {
  if (form.title.trim().length < 3) return "Notification title must be at least 3 characters.";
  if (form.message.trim().length < 3) return "Notification message must be at least 3 characters.";
  if (form.recipientType === "specific_user" && !form.recipient.trim()) return "Recipient user ID is required for specific-user notifications.";
  if (form.recipientType === "role_based" && !splitList(form.roles).length) return "At least one role is required for role-based notifications.";
  try {
    JSON.parse(form.metadata || "{}");
  } catch {
    return "Metadata must be valid JSON.";
  }
  return "";
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [summary, setSummary] = useState<NotificationSummary>(emptySummary);
  const [selectedNotification, setSelectedNotification] = useState<AdminNotification | null>(null);
  const [form, setForm] = useState<NotificationForm>(emptyForm);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [isRead, setIsRead] = useState("");
  const [recipientType, setRecipientType] = useState("");
  const [role, setRole] = useState("");
  const [includeExpired, setIncludeExpired] = useState("false");
  const [sortBy, setSortBy] = useState<SortBy>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalNotifications, setTotalNotifications] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy, sortOrder, includeExpired });
    if (search.trim()) params.set("search", search.trim());
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    if (priority) params.set("priority", priority);
    if (isRead) params.set("isRead", isRead);
    if (recipientType) params.set("recipientType", recipientType);
    if (role.trim()) params.set("role", role.trim());
    return params.toString();
  }, [page, search, type, category, priority, isRead, recipientType, role, includeExpired, sortBy, sortOrder]);

  const loadNotifications = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<NotificationListResponse>(`/api/notifications?${query}`);
      const loadedNotifications = response.data?.notifications ?? [];
      setNotifications(loadedNotifications);
      setSummary(response.data?.summary ?? emptySummary);
      setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
      setTotalNotifications(response.data?.pagination.total ?? 0);
      if (selectedNotification) {
        const refreshed = loadedNotifications.find((notification) => notification._id === selectedNotification._id) ?? null;
        setSelectedNotification(refreshed);
        if (refreshed) setForm(formFromNotification(refreshed));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load notifications");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, [query]);

  const updateForm = (field: keyof NotificationForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const startCreate = () => {
    setMode("create");
    setSelectedNotification(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const startEdit = (notification: AdminNotification) => {
    setMode("edit");
    setSelectedNotification(notification);
    setForm(formFromNotification(notification));
    setMessage("");
    setError("");
  };

  const saveNotification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      setIsSaving(false);
      return;
    }
    try {
      if (mode === "edit" && selectedNotification) {
        const response = await apiFetch<NotificationDetailResponse>(`/api/notifications/${selectedNotification._id}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form))
        });
        setSelectedNotification(response.data?.notification ?? null);
        setMessage("Notification updated successfully.");
      } else {
        await apiFetch<NotificationDetailResponse>("/api/notifications", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form))
        });
        setForm(emptyForm);
        setMessage("Notification created successfully.");
      }
      await loadNotifications();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save notification");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleRead = async (notification: AdminNotification) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<NotificationDetailResponse>(`/api/notifications/${notification._id}/${notification.isRead ? "unread" : "read"}`, { method: "PATCH" });
      setMessage(`Notification marked ${notification.isRead ? "unread" : "read"}.`);
      await loadNotifications();
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Unable to update notification read state");
    }
  };

  const markAllRead = async () => {
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<NotificationBulkResponse>(`/api/notifications/mark-all-read?includeExpired=${includeExpired}`, { method: "PATCH" });
      setMessage(`${response.data?.modifiedCount ?? 0} notifications marked read.`);
      await loadNotifications();
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "Unable to mark notifications read");
    }
  };

  const clearRead = async () => {
    if (!(await ask({ title: "Delete all notifications you have read?", text: "They are gone for your whole team, and you cannot undo this. Unread ones stay.", yes: "Delete all", danger: true }))) return;
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<NotificationBulkResponse>("/api/notifications/read/clear?scope=my", { method: "DELETE" });
      setMessage(`${response.data?.deletedCount ?? 0} read notifications cleared.`);
      await loadNotifications();
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : "Unable to clear read notifications");
    }
  };

  const deleteNotification = async (notification: AdminNotification) => {
    if (!(await ask({ title: "Delete this notification?", text: `"${notification.title}" is gone for your whole team, and you cannot undo this.`, yes: "Delete", danger: true }))) return;
    setDeletingId(notification._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/notifications/${notification._id}`, { method: "DELETE" });
      if (selectedNotification?._id === notification._id) startCreate();
      setMessage("Notification deleted successfully.");
      await loadNotifications();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete notification");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Notifications</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Admin Notification Center</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create operational alerts, filter inbox events, and manage read state.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void markAllRead()} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">Mark all read</button>
              <button type="button" onClick={() => void clearRead()} className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white">Clear read</button>
              <Link href="/dashboard" className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">Dashboard</Link>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryCard label="Total" value={String(summary.total)} />
            <SummaryCard label="Unread" value={String(summary.unread)} />
            <SummaryCard label="Read" value={String(summary.read)} />
            <SummaryCard label="Urgent" value={String(summary.urgent)} />
            <SummaryCard label="High" value={String(summary.high)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-4">
              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <Input label="Search" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Title, message, URL..." />
                  <Select value={type} onChange={(value) => { setType(value); setPage(1); }} options={typeOptions} label="All types" />
                  <Select value={category} onChange={(value) => { setCategory(value); setPage(1); }} options={categoryOptions} label="All categories" />
                  <Select value={priority} onChange={(value) => { setPriority(value); setPage(1); }} options={priorityOptions} label="All priorities" />
                  <Select value={isRead} onChange={(value) => { setIsRead(value); setPage(1); }} options={["true", "false"]} label="Read state" />
                  <Select value={recipientType} onChange={(value) => { setRecipientType(value); setPage(1); }} options={recipientTypes} label="Recipient type" />
                  <Input label="Role" value={role} onChange={(value) => { setRole(value); setPage(1); }} placeholder="store_admin" />
                  <Select value={includeExpired} onChange={(value) => { setIncludeExpired(value || "false"); setPage(1); }} options={["false", "true"]} label="Expired" />
                  <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                  <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                      <tr>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Notification</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Type</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Recipient</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {isLoading ? (
                        <tr><td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>Loading notifications...</td></tr>
                      ) : notifications.length ? (
                        notifications.map((notification) => (
                          <tr key={notification._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedNotification?._id === notification._id ? "bg-zinc-900/70" : ""}`}>
                            <td className="min-w-[320px] border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{notification.title}</p>
                              <p className="mt-1 max-w-xl text-zinc-400">{notification.message}</p>
                              {notification.actionUrl ? <p className="mt-1 text-xs font-semibold text-sky-400">{notification.actionLabel || notification.actionUrl}</p> : null}
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex flex-col gap-2">
                                <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${typeStyles[notification.type]}`}>{notification.type}</span>
                                <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${priorityStyles[notification.priority]}`}>{notification.priority}</span>
                                <span className="text-xs capitalize text-zinc-500">{formatLabel(notification.category)}</span>
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <p className="font-medium capitalize text-zinc-300">{formatLabel(notification.recipientType)}</p>
                              <p className="mt-1 text-xs text-zinc-500">{notification.recipientType === "role_based" ? notification.roles.join(", ") : relationName(notification.recipient)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${notification.isRead ? "border-zinc-700 bg-zinc-800 text-zinc-400" : "border-sky-500/50 bg-sky-500/10 text-sky-400"}`}>{notification.isRead ? "Read" : "Unread"}</span>
                              <p className="mt-2 text-xs text-zinc-500">Expires {formatDate(notification.expiresAt)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4 text-zinc-500">{formatDate(notification.createdAt)}</td>
                            <td className="px-4 py-4">
                              <div className="flex w-36 flex-col gap-2">
                                <button type="button" onClick={() => startEdit(notification)} className="rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">Edit</button>
                                <button type="button" onClick={() => void toggleRead(notification)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900">{notification.isRead ? "Unread" : "Read"}</button>
                                <button type="button" disabled={deletingId === notification._id} onClick={() => void deleteNotification(notification)} className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:opacity-50">{deletingId === notification._id ? "Deleting..." : "Delete"}</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>No notifications found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-400">Page {page} of {totalPages}. Showing {notifications.length} of {totalNotifications}.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Previous</button>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Next</button>
                  </div>
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{mode === "edit" ? "Edit notification" : "Create notification"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{mode === "edit" ? selectedNotification?.title ?? "Selected notification" : "New notification"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">New</button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveNotification}>
                <Input label="Title" value={form.title} onChange={(value) => updateForm("title", value)} />
                <Textarea label="Message" value={form.message} onChange={(value) => updateForm("message", value)} rows={4} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select value={form.type} onChange={(value) => updateForm("type", value)} options={typeOptions} label="Type" />
                  <Select value={form.category} onChange={(value) => updateForm("category", value)} options={categoryOptions} label="Category" />
                  <Select value={form.priority} onChange={(value) => updateForm("priority", value)} options={priorityOptions} label="Priority" />
                  <Select value={form.recipientType} onChange={(value) => updateForm("recipientType", value)} options={recipientTypes} label="Recipient type" />
                </div>
                {form.recipientType === "specific_user" ? <Input label="Recipient user ID" value={form.recipient} onChange={(value) => updateForm("recipient", value)} /> : null}
                {form.recipientType === "role_based" ? <Input label="Roles, comma separated" value={form.roles} onChange={(value) => updateForm("roles", value)} placeholder="store_admin" /> : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Action URL" value={form.actionUrl} onChange={(value) => updateForm("actionUrl", value)} />
                  <Input label="Action label" value={form.actionLabel} onChange={(value) => updateForm("actionLabel", value)} />
                  <Select value={form.entityType} onChange={(value) => updateForm("entityType", value)} options={entityTypes} label="Entity type" />
                  <Input label="Entity ID" value={form.entityId} onChange={(value) => updateForm("entityId", value)} />
                </div>
                <Input label="Expires at" value={form.expiresAt} onChange={(value) => updateForm("expiresAt", value)} type="datetime-local" />
                <Textarea label="Metadata JSON" value={form.metadata} onChange={(value) => updateForm("metadata", value)} rows={5} />
                <button type="submit" disabled={isSaving} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500">{isSaving ? "Saving..." : mode === "edit" ? "Save notification" : "Create notification"}</button>
              </form>
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700"><p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p></article>;
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"><option value="">{label}</option>{options.map((option) => <option key={option} value={option}>{formatLabel(option)}</option>)}</select>;
}

function Input({ label, value, onChange, type = "text", placeholder = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" /></label>;
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" /></label>;
}
