"use client";

import { useState, type FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../components/listParts";
import { Input, RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { downloadCsv, toCsv } from "../lib/csv";
import { useData } from "../lib/useData";
import { when } from "../orders/steps";
import type { NewsletterSubscriber, SubscriberListResponse, SubscriberStatus } from "./types";

const nothing: Record<SubscriberStatus, string> = {
  subscribed: "Nobody yet. People sign up at the bottom of your store.",
  unsubscribed: "Nobody has stopped your news.",
  blocked: "Nobody is blocked."
};

export default function NewsletterPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Subscribers />
      </AdminLayout>
    </AuthGuard>
  );
}

function Subscribers() {
  const toast = useAdminToast();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayChange = tier === "owner" || tier === "manager";
  const [status, setStatus] = useState<SubscriberStatus>("subscribed");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, isLoading, mutate } = useData<SubscriberListResponse>(`/api/newsletter/subscribers?${new URLSearchParams({ page: String(page), limit: "20", status, ...(search ? { search } : {}) })}`);
  const { counts, subscribers = [] } = data ?? {};

  const run = async (work: () => Promise<unknown>, done: string, problem = "This could not be saved. Please try again.") => {
    setIsBusy(true);
    try {
      await work();
      toast.success(done);
      await mutate();
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, problem));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const everybody = async () => (await apiFetch<{ subscribers: Pick<NewsletterSubscriber, "email" | "name" | "phone">[] }>("/api/newsletter/subscribers/active?limit=10000")).data?.subscribers ?? [];

  const change = async (person: NewsletterSubscriber, next: SubscriberStatus) => {
    if (next === "unsubscribed" && person.status === "subscribed" && !(await ask({ title: "Take them off your list?", text: `${person.email} gets no more news from you. They can sign up again themselves.`, yes: "Take off" }))) return;
    await run(() => apiFetch(`/api/newsletter/subscribers/${person._id}/status`, { method: "PATCH", body: JSON.stringify({ status: next }) }), next === "subscribed" ? "They are on your list again." : "They get no more news.");
  };

  const remove = async (person: NewsletterSubscriber) => {
    if (!(await ask({ title: "Delete this address?", text: `${person.email} is removed for good, and you cannot undo this.`, yes: "Delete", danger: true }))) return;
    await run(() => apiFetch(`/api/newsletter/subscribers/${person._id}`, { method: "DELETE" }), "The address was deleted.");
  };

  return (
    <ListPage>
      <PageHead
        title="Newsletter list"
        action={
          counts?.subscribed ? (
            <button
              type="button"
              disabled={isBusy}
              className={`${primaryButton} disabled:opacity-60`}
              onClick={() => void run(async () => downloadCsv("newsletter-list.csv", toCsv([["Email", "Name", "Phone"], ...(await everybody()).map(({ email, name, phone }) => [email, name, phone])])), "Your list is in your downloads.", "The list could not be read. Please try again.")}
            >
              Download the list
            </button>
          ) : null
        }
      >
        People who want to hear from you. Download the list, and send your news with a mail program such as Mailchimp or Brevo.
      </PageHead>

      <div className="space-y-3">
        <Tabs<SubscriberStatus>
          label="Which people"
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
          tabs={[["subscribed", "Want your news", counts?.subscribed], ["unsubscribed", "Stopped it", counts?.unsubscribed], ...(counts?.blocked || status === "blocked" ? [["blocked", "Blocked", counts?.blocked] as const] : [])]}
        />
        <div className="flex gap-2 sm:gap-3">
          <SearchBox
            label="Find somebody"
            placeholder="Email or name"
            onSearch={(next) => {
              setSearch(next);
              setPage(1);
            }}
          />
          {mayChange ? <button type="button" aria-expanded={isAdding} onClick={() => setIsAdding(!isAdding)} className="h-12 shrink-0 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Add somebody</button> : null}
        </div>
      </div>

      {isAdding ? <AddForm isBusy={isBusy} onAdd={async (person) => { if (await run(() => apiFetch("/api/newsletter/subscribers", { method: "POST", body: JSON.stringify(person) }), `${person.email} is on your list.`)) setIsAdding(false); }} /> : null}

      <ListState error={error} problem="Your list could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!subscribers.length} empty={search ? `Nobody found for “${search}”.` : nothing[status]}>
        <ul className={listFrame}>
          {subscribers.map((person) => (
            <li key={person._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5">
              <div className="min-w-0 flex-1 basis-56">
                <p className="break-all font-semibold leading-6 text-strong">{person.email}</p>
                <p className="text-sm leading-6 text-zinc-400">{[person.name, when((person.status === "subscribed" ? person.subscribedAt : person.unsubscribedAt) ?? person.createdAt).replace(/, \d\d:\d\d$/, "")].filter(Boolean).join(" · ")}</p>
              </div>
              {mayChange ? (
                <div className="flex gap-2">
                  {person.status === "subscribed" ? <RowButton disabled={isBusy} onClick={() => void change(person, "unsubscribed")}>Take off</RowButton> : null}
                  {person.status === "blocked" ? <RowButton disabled={isBusy} onClick={() => void change(person, "unsubscribed")}>Allow again</RowButton> : null}
                  {person.status === "subscribed" ? null : <RowButton danger disabled={isBusy} onClick={() => void remove(person)}>Delete</RowButton>}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function AddForm({ isBusy, onAdd }: { isBusy: boolean; onAdd: (person: { email: string; name: string }) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onAdd({ email: email.trim().toLowerCase(), name: name.trim() });
  };
  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Email address" value={email} onChange={setEmail} />
        <Input label="Name (optional)" value={name} onChange={setName} />
      </div>
      <p className="text-sm leading-6 text-zinc-400">Only add people who said yes. Others will mark your emails as spam.</p>
      <button type="submit" disabled={isBusy || !/^\S+@\S+\.\S+$/.test(email.trim())} className="min-h-11 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">Add to the list</button>
    </form>
  );
}
