"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type {
  ContactMessage,
  ContactMessageCategory,
  ContactMessageDetailResponse,
  ContactMessageListResponse,
  ContactMessagePriority,
  ContactMessagesSummary,
  ContactMessageSource,
  ContactMessageStatus,
  ContactMessageType,
  ContactUserRef
} from "./types";
import { ask } from "../components/AskWindow";

const statusOptions: ContactMessageStatus[] = ["new", "read", "in_progress", "replied", "resolved", "closed", "spam"];
const priorityOptions: ContactMessagePriority[] = ["low", "normal", "high", "urgent"];
const typeOptions: ContactMessageType[] = ["contact", "support", "complaint", "inquiry", "bulk_order", "return_request", "refund_request", "order_issue", "product_question", "other"];
const categoryOptions: ContactMessageCategory[] = ["general", "orders", "shipping", "returns", "refunds", "payments", "products", "technical", "partnership", "other"];
const sourceOptions: ContactMessageSource[] = ["website_contact_form", "product_page", "order_page", "checkout_page", "footer", "admin", "other"];
const sortOptions = ["createdAt", "updatedAt", "subject", "priority", "status"] as const;
const sortDirections = ["asc", "desc"] as const;

const statusStyles: Record<ContactMessageStatus, string> = {
  new: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  read: "border-zinc-700 bg-zinc-800 text-zinc-300",
  in_progress: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  replied: "border-indigo-500/50 bg-indigo-500/10 text-indigo-400",
  resolved: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  closed: "border-zinc-600 bg-zinc-800 text-zinc-300",
  spam: "border-red-500/50 bg-red-500/10 text-red-400"
};

const priorityStyles: Record<ContactMessagePriority, string> = {
  low: "border-zinc-700 bg-zinc-800 text-zinc-300",
  normal: "border-sky-500/50 bg-sky-500/10 text-sky-400",
  high: "border-orange-500/50 bg-orange-500/10 text-orange-400",
  urgent: "border-red-500/50 bg-red-500/10 text-red-400"
};

const emptySummary: ContactMessagesSummary = {
  total: 0,
  new: 0,
  read: 0,
  inProgress: 0,
  resolved: 0,
  urgent: 0,
  unread: 0
};

const emptyForm = {
  subject: "",
  category: "general" as ContactMessageCategory,
  type: "contact" as ContactMessageType,
  adminNotes: "",
  responseMessage: "",
  assignedTo: "",
  status: "new" as ContactMessageStatus,
  priority: "normal" as ContactMessagePriority,
  isRead: false
};

type ContactForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string | null) => {
  if (!value) return "None";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const userName = (user: ContactUserRef) => (typeof user === "string" ? user : user?.name || user?.email || user?._id || "Unassigned");
const userId = (user: ContactUserRef) => (typeof user === "string" ? user : user?._id ?? "");
const messageInitials = (message: ContactMessage) => (message.name || message.email || "CM").slice(0, 2).toUpperCase();
const messagePreview = (value: string) => (value.length > 120 ? `${value.slice(0, 120)}...` : value);

const formFromMessage = (message: ContactMessage): ContactForm => ({
  subject: message.subject,
  category: message.category,
  type: message.type,
  adminNotes: message.adminNotes,
  responseMessage: message.responseMessage,
  assignedTo: userId(message.assignedTo),
  status: message.status,
  priority: message.priority,
  isRead: message.isRead
});

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [form, setForm] = useState<ContactForm>(emptyForm);
  const [summary, setSummary] = useState<ContactMessagesSummary>(emptySummary);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [isRead, setIsRead] = useState("");
  const [source, setSource] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMessages, setTotalMessages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sortBy,
      sortOrder
    });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    if (isRead) params.set("isRead", isRead);
    if (source) params.set("source", source);
    return params.toString();
  }, [page, search, status, priority, type, category, isRead, source, sortBy, sortOrder]);

  const loadMessages = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ContactMessageListResponse>(`/api/contact/messages?${query}`);
      const loadedMessages = response.data?.messages ?? [];
      setMessages(loadedMessages);
      setSummary(response.data?.summary ?? emptySummary);
      setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
      setTotalMessages(response.data?.pagination.total ?? 0);
      if (selectedMessage) {
        const refreshedMessage = loadedMessages.find((item) => item._id === selectedMessage._id) ?? selectedMessage;
        setSelectedMessage(refreshedMessage);
        setForm(formFromMessage(refreshedMessage));
      } else {
        const firstMessage = loadedMessages[0];
        if (firstMessage) {
          setSelectedMessage(firstMessage);
          setForm(formFromMessage(firstMessage));
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load contact messages");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadMessages();
  }, [query]);

  const updateForm = (field: keyof ContactForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const selectMessage = async (contactMessage: ContactMessage) => {
    setSelectedMessage(contactMessage);
    setForm(formFromMessage(contactMessage));
    setMessage("");
    setError("");
    setIsDetailLoading(true);
    try {
      const response = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${contactMessage._id}`);
      const loadedMessage = response.data?.message ?? contactMessage;
      setSelectedMessage(loadedMessage);
      setForm(formFromMessage(loadedMessage));
    } catch (detailError) {
      setError(detailError instanceof Error ? detailError.message : "Unable to load message detail");
    } finally {
      setIsDetailLoading(false);
    }
  };

  const saveMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMessage) return;

    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      let savedMessage = selectedMessage;
      const updateResponse = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${selectedMessage._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          subject: form.subject.trim(),
          category: form.category,
          type: form.type,
          adminNotes: form.adminNotes.trim(),
          responseMessage: form.responseMessage.trim(),
          assignedTo: form.assignedTo.trim() || null
        })
      });
      savedMessage = updateResponse.data?.message ?? savedMessage;

      if (form.status !== savedMessage.status) {
        const statusResponse = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${selectedMessage._id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: form.status })
        });
        savedMessage = statusResponse.data?.message ?? savedMessage;
      }

      if (form.priority !== savedMessage.priority) {
        const priorityResponse = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${selectedMessage._id}/priority`, {
          method: "PATCH",
          body: JSON.stringify({ priority: form.priority })
        });
        savedMessage = priorityResponse.data?.message ?? savedMessage;
      }

      if (form.isRead !== savedMessage.isRead) {
        const readResponse = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${selectedMessage._id}/read`, {
          method: "PATCH",
          body: JSON.stringify({ isRead: form.isRead })
        });
        savedMessage = readResponse.data?.message ?? savedMessage;
      }

      setSelectedMessage(savedMessage);
      setForm(formFromMessage(savedMessage));
      setMessage("Contact message updated successfully.");
      await loadMessages();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update contact message");
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (contactMessage: ContactMessage, nextStatus: ContactMessageStatus) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${contactMessage._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      setMessage(`Message marked ${formatLabel(nextStatus)}.`);
      await loadMessages();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update message status");
    }
  };

  const toggleRead = async (contactMessage: ContactMessage) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${contactMessage._id}/read`, {
        method: "PATCH",
        body: JSON.stringify({ isRead: !contactMessage.isRead })
      });
      setMessage(`Message marked ${contactMessage.isRead ? "unread" : "read"}.`);
      await loadMessages();
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Unable to update read state");
    }
  };

  const deleteMessage = async (contactMessage: ContactMessage) => {
    if (!(await ask({ title: "Delete this message?", text: `"${contactMessage.subject}" from ${contactMessage.email}. You cannot undo this.`, yes: "Delete", danger: true }))) return;

    setDeletingId(contactMessage._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/contact/messages/${contactMessage._id}`, { method: "DELETE" });
      if (selectedMessage?._id === contactMessage._id) {
        setSelectedMessage(null);
        setForm(emptyForm);
      }
      setMessage("Contact message deleted successfully.");
      if (messages.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadMessages();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete contact message");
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
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Contact messages</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Customer Inbox</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Review customer messages, manage priority and status, and record admin responses.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            <SummaryCard label="Total" value={String(summary.total)} />
            <SummaryCard label="Unread" value={String(summary.unread)} />
            <SummaryCard label="New" value={String(summary.new)} />
            <SummaryCard label="In progress" value={String(summary.inProgress)} />
            <SummaryCard label="Resolved" value={String(summary.resolved)} />
            <SummaryCard label="Urgent" value={String(summary.urgent)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-4">
              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <Input label="Search messages" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Name, email, subject..." />
                  <Select value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={statusOptions} label="All statuses" />
                  <Select value={priority} onChange={(value) => { setPriority(value); setPage(1); }} options={priorityOptions} label="All priorities" />
                  <Select value={type} onChange={(value) => { setType(value); setPage(1); }} options={typeOptions} label="All types" />
                  <Select value={category} onChange={(value) => { setCategory(value); setPage(1); }} options={categoryOptions} label="All categories" />
                  <Select value={source} onChange={(value) => { setSource(value); setPage(1); }} options={sourceOptions} label="All sources" />
                  <Select value={isRead} onChange={(value) => { setIsRead(value); setPage(1); }} options={["true", "false"]} label="Read state" />
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                    <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
                  </div>
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                      <tr>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Message</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Type</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Priority</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Received</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {isLoading ? (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                            Loading contact messages...
                          </td>
                        </tr>
                      ) : messages.length ? (
                        messages.map((contactMessage) => (
                          <tr key={contactMessage._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedMessage?._id === contactMessage._id ? "bg-zinc-900/70" : ""}`}>
                            <td className="min-w-[340px] border-r border-zinc-800 px-4 py-4">
                              <button type="button" onClick={() => void selectMessage(contactMessage)} className="flex w-full items-start gap-3 text-left">
                                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border text-xs font-bold ${contactMessage.isRead ? "border-zinc-700 bg-zinc-800 text-zinc-300" : "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"}`}>
                                  {messageInitials(contactMessage)}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-semibold text-white">{contactMessage.subject}</p>
                                    {!contactMessage.isRead ? <span className="rounded-full border border-sky-500/50 bg-sky-500/10 px-2 py-0.5 text-xs font-bold text-sky-400">Unread</span> : null}
                                  </div>
                                  <p className="mt-1 text-zinc-300">{contactMessage.name} - {contactMessage.email}</p>
                                  <p className="mt-1 max-w-xl text-zinc-500">{messagePreview(contactMessage.message)}</p>
                                </div>
                              </button>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex flex-col gap-2">
                                <span className="w-fit rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-bold capitalize text-zinc-300">{formatLabel(contactMessage.type)}</span>
                                <span className="w-fit rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-semibold capitalize text-zinc-500">{formatLabel(contactMessage.category)}</span>
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyles[contactMessage.status]}`}>{formatLabel(contactMessage.status)}</span>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${priorityStyles[contactMessage.priority]}`}>{contactMessage.priority}</span>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4 text-zinc-500">{formatDate(contactMessage.createdAt)}</td>
                            <td className="px-4 py-4">
                              <div className="flex w-40 flex-col gap-2">
                                <select
                                  value={contactMessage.status}
                                  onChange={(event) => void updateStatus(contactMessage, event.target.value as ContactMessageStatus)}
                                  className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold capitalize text-white outline-none focus:border-emerald-500"
                                >
                                  {statusOptions.map((option) => (
                                    <option key={option} value={option}>
                                      {formatLabel(option)}
                                    </option>
                                  ))}
                                </select>
                                <button type="button" onClick={() => void toggleRead(contactMessage)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900">
                                  {contactMessage.isRead ? "Mark unread" : "Mark read"}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === contactMessage._id}
                                  onClick={() => void deleteMessage(contactMessage)}
                                  className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {deletingId === contactMessage._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                            No contact messages found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-400">
                    Page {page} of {totalPages}. Showing {messages.length} of {totalMessages}.
                  </p>
                  <div className="flex gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                      Previous
                    </button>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              {selectedMessage ? (
                <form className="space-y-4" onSubmit={saveMessage}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Message detail</p>
                      <h2 className="mt-1 text-xl font-semibold text-white">{selectedMessage.subject}</h2>
                      <p className="mt-1 text-sm text-zinc-500">{selectedMessage.name} - {selectedMessage.email}</p>
                    </div>
                    {isDetailLoading ? <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-400">Loading</span> : null}
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Customer message</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{selectedMessage.message}</p>
                    <div className="mt-3 grid gap-2 text-xs text-zinc-500 sm:grid-cols-2">
                      <p>Phone: {selectedMessage.phone || "None"}</p>
                      <p>Source: {formatLabel(selectedMessage.source)}</p>
                      <p>Created: {formatDate(selectedMessage.createdAt)}</p>
                      <p>Assigned: {userName(selectedMessage.assignedTo)}</p>
                    </div>
                  </div>

                  <Input label="Subject" value={form.subject} onChange={(value) => updateForm("subject", value)} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-zinc-300">Status</span>
                      <Select value={form.status} onChange={(value) => updateForm("status", value as ContactMessageStatus)} options={statusOptions} label="Select status" />
                    </label>
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-zinc-300">Priority</span>
                      <Select value={form.priority} onChange={(value) => updateForm("priority", value as ContactMessagePriority)} options={priorityOptions} label="Select priority" />
                    </label>
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-zinc-300">Type</span>
                      <Select value={form.type} onChange={(value) => updateForm("type", value as ContactMessageType)} options={typeOptions} label="Select type" />
                    </label>
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-zinc-300">Category</span>
                      <Select value={form.category} onChange={(value) => updateForm("category", value as ContactMessageCategory)} options={categoryOptions} label="Select category" />
                    </label>
                  </div>
                  <Input label="Assigned user ID" value={form.assignedTo} onChange={(value) => updateForm("assignedTo", value)} placeholder="Optional Mongo user ID" />
                  <Textarea label="Admin notes" value={form.adminNotes} onChange={(value) => updateForm("adminNotes", value)} rows={4} />
                  <Textarea label="Response message" value={form.responseMessage} onChange={(value) => updateForm("responseMessage", value)} rows={5} />
                  <Checkbox label="Marked as read" checked={form.isRead} onChange={(value) => updateForm("isRead", value)} />
                  <button type="submit" disabled={isSaving || !form.subject.trim()} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">
                    {isSaving ? "Saving..." : "Save message"}
                  </button>
                </form>
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-700 p-8 text-center">
                  <p className="text-sm font-semibold text-zinc-300">No message selected</p>
                  <p className="mt-1 text-sm text-zinc-500">Select a contact message to review details and add admin notes.</p>
                </div>
              )}
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {formatLabel(option)}
        </option>
      ))}
    </select>
  );
}

function Input({ label, value, onChange, placeholder = "" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200">
      <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      <span>{label}</span>
    </label>
  );
}
