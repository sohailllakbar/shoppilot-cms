"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { NewsletterSubscriber, SubscriberDetailResponse, SubscriberListResponse, SubscriberSource, SubscriberStatus } from "./types";

const statusOptions: SubscriberStatus[] = ["subscribed", "unsubscribed", "blocked"];
const sourceOptions: SubscriberSource[] = ["website_footer", "popup", "checkout", "account", "admin", "other"];
const sortOptions = ["createdAt", "updatedAt", "email", "subscribedAt"] as const;
const sortDirections = ["asc", "desc"] as const;

const statusStyles: Record<SubscriberStatus, string> = {
  subscribed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unsubscribed: "bg-amber-50 text-amber-700 ring-amber-200",
  blocked: "bg-red-50 text-red-700 ring-red-200"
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
    const confirmed = window.confirm(`Delete subscriber "${subscriber.email}"?`);
    if (!confirmed) return;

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
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Newsletter</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Subscriber Management</h1>
              <p className="mt-1 text-sm text-slate-500">Manage marketing subscribers, sources, interests, tags, and subscription status.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total subscribers" value={String(totalSubscribers)} />
            <SummaryCard label="Subscribed page" value={String(subscribedOnPage)} />
            <SummaryCard label="Marketing page" value={String(marketingOnPage)} />
            <SummaryCard label="Blocked page" value={String(blockedOnPage)} />
          </section>

          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="grid gap-3 border-b border-slate-200 p-4 2xl:grid-cols-[minmax(260px,1fr)_155px_165px_150px_145px_115px]">
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search email, name, phone, source, tags"
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                />
                <Select value={status} onChange={setStatus} options={statusOptions} label="All status" />
                <Select value={source} onChange={setSource} options={sourceOptions} label="All sources" />
                <select
                  value={acceptsMarketing}
                  onChange={(event) => {
                    setAcceptsMarketing(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Subscriber</th>
                      <th className="px-4 py-3 font-semibold">Source</th>
                      <th className="px-4 py-3 font-semibold">Interests</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Dates</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <tr>
                        <td className="px-4 py-10 text-center text-slate-500" colSpan={6}>
                          Loading subscribers...
                        </td>
                      </tr>
                    ) : subscribers.length ? (
                      subscribers.map((subscriber) => (
                        <tr key={subscriber._id} className={`align-top hover:bg-slate-50 ${selectedSubscriber?._id === subscriber._id ? "bg-slate-50" : ""}`}>
                          <td className="min-w-[300px] px-4 py-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-xs font-bold text-white">{initials(subscriber)}</div>
                              <div>
                                <p className="font-semibold text-slate-950">{subscriber.email}</p>
                                <p className="mt-1 text-slate-700">{subscriber.name || "No name"}</p>
                                <p className="mt-1 text-slate-500">{subscriber.phone || "No phone"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold capitalize text-slate-700">{formatLabel(subscriber.source)}</span>
                          </td>
                          <td className="px-4 py-4">
                            <TagList values={[...subscriber.interests, ...subscriber.tags]} />
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-col gap-2">
                              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ${statusStyles[subscriber.status]}`}>{subscriber.status}</span>
                              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${subscriber.acceptsMarketing ? "bg-blue-50 text-blue-700 ring-blue-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                                {subscriber.acceptsMarketing ? "Marketing" : "No marketing"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-slate-500">
                            <p>Sub: {formatDate(subscriber.subscribedAt)}</p>
                            <p className="mt-1">Unsub: {formatDate(subscriber.unsubscribedAt)}</p>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex w-44 flex-col gap-2">
                              <select
                                value={subscriber.status}
                                onChange={(event) => void updateSubscriberStatus(subscriber, event.target.value as SubscriberStatus)}
                                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold capitalize text-slate-700 outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                              >
                                {statusOptions.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                              <div className="flex gap-2">
                                <button type="button" onClick={() => startEdit(subscriber)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === subscriber._id}
                                  onClick={() => void deleteSubscriber(subscriber)}
                                  className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {deletingId === subscriber._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                              <button type="button" disabled={subscriber.status === "unsubscribed"} onClick={() => void unsubscribeSubscriber(subscriber)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
                                Unsubscribe
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-10 text-center text-slate-500" colSpan={6}>
                          No subscribers found.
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
                  <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
                    Previous
                  </button>
                  <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
                    Next
                  </button>
                </div>
              </div>
            </section>

            <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:sticky xl:top-24">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase text-slate-500">{mode === "edit" ? "Edit subscriber" : "Add subscriber"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-950">{mode === "edit" ? selectedSubscriber?.email ?? "Selected subscriber" : "New subscriber"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  New
                </button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveSubscriber}>
                <Input label="Email" value={form.email} onChange={(value) => updateForm("email", value)} disabled={mode === "edit"} />
                <Input label="Name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Input label="Phone" value={form.phone} onChange={(value) => updateForm("phone", value)} />
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Source</span>
                  <Select value={form.source} onChange={(value) => updateForm("source", value as SubscriberSource)} options={sourceOptions} label="Select source" />
                </label>
                <Input label="Interests, comma separated" value={form.interests} onChange={(value) => updateForm("interests", value)} />
                <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                {mode === "edit" ? (
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Current status</span>
                    <Select value={form.status} onChange={(value) => updateForm("status", value as SubscriberStatus)} options={statusOptions} label="Select status" />
                  </label>
                ) : null}
                <Checkbox label="Accepts marketing" checked={form.acceptsMarketing} onChange={(value) => updateForm("acceptsMarketing", value)} />
                {mode === "edit" && form.status === "unsubscribed" ? <Textarea label="Unsubscribe reason" value={form.unsubscribeReason} onChange={(value) => updateForm("unsubscribeReason", value)} /> : null}
                <button type="submit" disabled={isSaving || !form.email.trim()} className="h-10 w-full rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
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
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}

function TagList({ values }: { values: string[] }) {
  return (
    <div className="flex max-w-xs flex-wrap gap-1.5">
      {values.length ? (
        values.map((value) => (
          <span key={value} className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
            {value}
          </span>
        ))
      ) : (
        <span className="text-slate-400">No tags</span>
      )}
    </div>
  );
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 disabled:bg-slate-100 disabled:text-slate-500"
      />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
      {label}
    </label>
  );
}
