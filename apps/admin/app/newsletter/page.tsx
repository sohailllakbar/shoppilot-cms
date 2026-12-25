"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { NewsletterSubscriber, SubscriberDetailResponse, SubscriberListResponse, SubscriberSource, SubscriberStatus } from "./types";
import { ask } from "../components/AskWindow";

const statusOptions: SubscriberStatus[] = ["subscribed", "unsubscribed", "blocked"];
const sourceOptions: SubscriberSource[] = ["website_footer", "popup", "checkout", "account", "admin", "other"];
const sortOptions = ["createdAt", "updatedAt", "email", "subscribedAt"] as const;
const sortDirections = ["asc", "desc"] as const;

const statusStyles: Record<SubscriberStatus, string> = {
  subscribed: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  unsubscribed: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  blocked: "border-red-500/50 bg-red-500/10 text-red-400"
};

const emptyForm = {
  email: "",
  name: "",
  phone: "",
  source: "admin" as SubscriberSource,
  interests: "",
  tags: "",
  acceptsMarketing: true,
  status: "subscribed" as SubscriberStatus,
  unsubscribeReason: ""
};

type SubscriberForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string | null) => {
  if (!value) return "None";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};
const initials = (subscriber: NewsletterSubscriber) => (subscriber.name || subscriber.email || "NS").slice(0, 2).toUpperCase();
const formFromSubscriber = (subscriber: NewsletterSubscriber): SubscriberForm => ({
  email: subscriber.email,
  name: subscriber.name,
  phone: subscriber.phone,
  source: subscriber.source,
  interests: subscriber.interests.join(", "),
  tags: subscriber.tags.join(", "),
  acceptsMarketing: subscriber.acceptsMarketing,
  status: subscriber.status,
  unsubscribeReason: subscriber.unsubscribeReason
});

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [acceptsMarketing, setAcceptsMarketing] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSubscribers, setTotalSubscribers] = useState(0);
  const [form, setForm] = useState<SubscriberForm>(emptyForm);
  const [selectedSubscriber, setSelectedSubscriber] = useState<NewsletterSubscriber | null>(null);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [isLoading, setIsLoading] = useState(true);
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
    if (source) params.set("source", source);
    if (acceptsMarketing) params.set("acceptsMarketing", acceptsMarketing);
    return params.toString();
  }, [page, search, status, source, acceptsMarketing, sortBy, sortOrder]);

  const loadSubscribers = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<SubscriberListResponse>(`/api/newsletter/subscribers?${query}`);
      const loadedSubscribers = response.data?.subscribers ?? [];
      setSubscribers(loadedSubscribers);
      setTotalPages(Math.max(1, response.data?.pagination.totalPages || 1));
      setTotalSubscribers(response.data?.pagination.total ?? 0);
      if (selectedSubscriber) {
        setSelectedSubscriber(loadedSubscribers.find((subscriber) => subscriber._id === selectedSubscriber._id) ?? null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load subscribers");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSubscribers();
  }, [query]);

  const updateForm = (field: keyof SubscriberForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: field === "email" && typeof value === "string" ? value.toLowerCase() : value }));
  };

  const startCreate = () => {
    setMode("create");
    setSelectedSubscriber(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const startEdit = (subscriber: NewsletterSubscriber) => {
    setMode("edit");
    setSelectedSubscriber(subscriber);
    setForm(formFromSubscriber(subscriber));
    setMessage("");
    setError("");
  };

  const saveSubscriber = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      if (mode === "edit" && selectedSubscriber) {
        const response = await apiFetch<SubscriberDetailResponse>(`/api/newsletter/subscribers/${selectedSubscriber._id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: form.name.trim(),
            phone: form.phone.trim(),
            source: form.source,
            interests: splitList(form.interests),
            tags: splitList(form.tags),
            acceptsMarketing: form.acceptsMarketing
          })
        });
        let savedSubscriber = response.data?.subscriber ?? null;
        if (form.status !== selectedSubscriber.status || form.acceptsMarketing !== selectedSubscriber.acceptsMarketing || form.unsubscribeReason !== selectedSubscriber.unsubscribeReason) {
          const statusResponse = await apiFetch<SubscriberDetailResponse>(`/api/newsletter/subscribers/${selectedSubscriber._id}/status`, {
            method: "PATCH",
            body: JSON.stringify({
              status: form.status,
              acceptsMarketing: form.acceptsMarketing,
              unsubscribeReason: form.status === "unsubscribed" ? form.unsubscribeReason || "Updated from admin UI." : ""
            })
          });
          savedSubscriber = statusResponse.data?.subscriber ?? savedSubscriber;
        }
        setSelectedSubscriber(savedSubscriber);
        setMessage("Subscriber updated successfully.");
      } else {
        await apiFetch<SubscriberDetailResponse>("/api/newsletter/subscribe", {
          method: "POST",
          body: JSON.stringify({
            email: form.email.trim().toLowerCase(),
            name: form.name.trim(),
            phone: form.phone.trim(),
            source: form.source,
            interests: splitList(form.interests),
            tags: splitList(form.tags),
            acceptsMarketing: form.acceptsMarketing
          })
        });
        setForm(emptyForm);
        setMode("create");
        setMessage("Subscriber added successfully.");
      }
      await loadSubscribers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save subscriber");
    } finally {
      setIsSaving(false);
    }
  };

  const updateSubscriberStatus = async (subscriber: NewsletterSubscriber, nextStatus: SubscriberStatus) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<SubscriberDetailResponse>(`/api/newsletter/subscribers/${subscriber._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          acceptsMarketing: nextStatus === "subscribed",
          unsubscribeReason: nextStatus === "unsubscribed" ? "Updated from admin UI." : ""
        })
      });
      setMessage(`Subscriber marked ${nextStatus}.`);
      await loadSubscribers();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update subscriber status");
    }
  };

  const unsubscribeSubscriber = async (subscriber: NewsletterSubscriber) => {
    setMessage("");
    setError("");
    try {
      await apiFetch("/api/newsletter/unsubscribe", {
        method: "PATCH",
        body: JSON.stringify({
          email: subscriber.email,
          unsubscribeReason: "Unsubscribed from admin UI."
        })
      });
      setMessage("Subscriber unsubscribed successfully.");
      await loadSubscribers();
    } catch (unsubscribeError) {
      setError(unsubscribeError instanceof Error ? unsubscribeError.message : "Unable to unsubscribe subscriber");
    }
  };

  const deleteSubscriber = async (subscriber: NewsletterSubscriber) => {
    if (!(await ask({ title: "Delete this subscriber?", text: `${subscriber.email} is removed from your list, and you cannot undo this. They can sign up again themselves.`, yes: "Delete", danger: true }))) return;

    setDeletingId(subscriber._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/newsletter/subscribers/${subscriber._id}`, { method: "DELETE" });
      if (selectedSubscriber?._id === subscriber._id) startCreate();
      setMessage("Subscriber deleted successfully.");
      if (subscribers.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadSubscribers();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete subscriber");
    } finally {
      setDeletingId("");
    }
  };

  const subscribedOnPage = subscribers.filter((subscriber) => subscriber.status === "subscribed").length;
  const marketingOnPage = subscribers.filter((subscriber) => subscriber.acceptsMarketing).length;
  const blockedOnPage = subscribers.filter((subscriber) => subscriber.status === "blocked").length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Newsletter</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Subscriber Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage marketing subscribers, sources, interests, tags, and subscription status.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total subscribers" value={String(totalSubscribers)} />
            <SummaryCard label="Subscribed page" value={String(subscribedOnPage)} />
            <SummaryCard label="Marketing page" value={String(marketingOnPage)} />
            <SummaryCard label="Blocked page" value={String(blockedOnPage)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 p-4 text-sm font-medium text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 2xl:grid-cols-[minmax(260px,1fr)_155px_165px_150px_145px_115px]">
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search email, name, phone, source, tags"
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <Select value={status} onChange={setStatus} options={statusOptions} label="All status" />
                <Select value={source} onChange={setSource} options={sourceOptions} label="All sources" />
                <select
                  value={acceptsMarketing}
                  onChange={(event) => {
                    setAcceptsMarketing(event.target.value);
                    setPage(1);
                  }}
                  className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">All marketing</option>
                  <option value="true">Accepts</option>
                  <option value="false">Declined</option>
                </select>
                <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                    <tr>
                      <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Subscriber</th>
                      <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Source</th>
                      <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Interests</th>
                      <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                      <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Dates</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {isLoading ? (
                      <tr>
                        <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                          Loading subscribers...
                        </td>
                      </tr>
                    ) : subscribers.length ? (
                      subscribers.map((subscriber) => (
                        <tr key={subscriber._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedSubscriber?._id === subscriber._id ? "bg-zinc-900/70" : ""}`}>
                          <td className="min-w-[300px] border-r border-zinc-800 px-4 py-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-800 text-xs font-bold text-zinc-300">{initials(subscriber)}</div>
                              <div>
                                <p className="font-semibold text-white">{subscriber.email}</p>
                                <p className="mt-1 text-zinc-300">{subscriber.name || "No name"}</p>
                                <p className="mt-1 text-zinc-500">{subscriber.phone || "No phone"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="border-r border-zinc-800 px-4 py-4">
                            <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-bold capitalize text-zinc-300">{formatLabel(subscriber.source)}</span>
                          </td>
                          <td className="border-r border-zinc-800 px-4 py-4">
                            <TagList values={[...subscriber.interests, ...subscriber.tags]} />
                          </td>
                          <td className="border-r border-zinc-800 px-4 py-4">
                            <div className="flex flex-col gap-2">
                              <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyles[subscriber.status]}`}>{subscriber.status}</span>
                              <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold ${subscriber.acceptsMarketing ? "border-sky-500/50 bg-sky-500/10 text-sky-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>
                                {subscriber.acceptsMarketing ? "Marketing" : "No marketing"}
                              </span>
                            </div>
                          </td>
                          <td className="border-r border-zinc-800 px-4 py-4 text-zinc-500">
                            <p>Sub: {formatDate(subscriber.subscribedAt)}</p>
                            <p className="mt-1">Unsub: {formatDate(subscriber.unsubscribedAt)}</p>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex w-44 flex-col gap-2">
                              <select
                                value={subscriber.status}
                                onChange={(event) => void updateSubscriberStatus(subscriber, event.target.value as SubscriberStatus)}
                                className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold capitalize text-white outline-none focus:border-emerald-500"
                              >
                                {statusOptions.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                              <div className="flex gap-2">
                                <button type="button" onClick={() => startEdit(subscriber)} className="rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === subscriber._id}
                                  onClick={() => void deleteSubscriber(subscriber)}
                                  className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {deletingId === subscriber._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                              <button type="button" disabled={subscriber.status === "unsubscribed"} onClick={() => void unsubscribeSubscriber(subscriber)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                                Unsubscribe
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>
                          No subscribers found.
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
                  <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                    Previous
                  </button>
                  <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
                    Next
                  </button>
                </div>
              </div>
            </section>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{mode === "edit" ? "Edit subscriber" : "Add subscriber"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{mode === "edit" ? selectedSubscriber?.email ?? "Selected subscriber" : "New subscriber"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">
                  New
                </button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveSubscriber}>
                <Input label="Email" value={form.email} onChange={(value) => updateForm("email", value)} disabled={mode === "edit"} />
                <Input label="Name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Input label="Phone" value={form.phone} onChange={(value) => updateForm("phone", value)} />
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-zinc-300">Source</span>
                  <Select value={form.source} onChange={(value) => updateForm("source", value as SubscriberSource)} options={sourceOptions} label="Select source" />
                </label>
                <Input label="Interests, comma separated" value={form.interests} onChange={(value) => updateForm("interests", value)} />
                <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                {mode === "edit" ? (
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">Current status</span>
                    <Select value={form.status} onChange={(value) => updateForm("status", value as SubscriberStatus)} options={statusOptions} label="Select status" />
                  </label>
                ) : null}
                <Checkbox label="Accepts marketing" checked={form.acceptsMarketing} onChange={(value) => updateForm("acceptsMarketing", value)} />
                {mode === "edit" && form.status === "unsubscribed" ? <Textarea label="Unsubscribe reason" value={form.unsubscribeReason} onChange={(value) => updateForm("unsubscribeReason", value)} /> : null}
                <button type="submit" disabled={isSaving || !form.email.trim()} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">
                  {isSaving ? "Saving..." : mode === "edit" ? "Save subscriber" : "Add subscriber"}
                </button>
              </form>
            </aside>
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

function TagList({ values }: { values: string[] }) {
  return (
    <div className="flex max-w-xs flex-wrap gap-1.5">
      {values.length ? (
        values.map((value) => (
          <span key={value} className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-xs font-semibold text-sky-300">
            {value}
          </span>
        ))
      ) : (
        <span className="text-zinc-500">No tags</span>
      )}
    </div>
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

function Input({ label, value, onChange, disabled = false }: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-zinc-800 disabled:text-zinc-500"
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
        rows={3}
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
