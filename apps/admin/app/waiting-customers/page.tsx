"use client";

import { whatsappLink } from "@shoppilot/shared";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { storefrontUrl } from "../lib/storefront";
import { useStoreSettings } from "../lib/useMoney";
import { ask } from "../components/AskWindow";

type Person = { id: string; name: string; phone: string; askedAt: string; toldAt: string | null };
type Group = { key: string; productId: string; productName: string; slug: string; image: string; choice: string; pieces: number; state: "ready" | "soldOut" | "hidden" | "deleted"; people: Person[] };
type Status = "waiting" | "told";

const day = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

const states: Record<Group["state"], (pieces: number) => [text: string, colours: string]> = {
  ready: (pieces) => [`Back in stock: ${pieces} ${pieces === 1 ? "piece" : "pieces"}`, "bg-emerald-500/15 text-emerald-300"],
  soldOut: () => ["Sold out", "bg-zinc-800 text-zinc-300"],
  hidden: () => ["In stock, but hidden in the store", "bg-amber-500/15 text-amber-300"],
  deleted: () => ["This product was deleted", "bg-red-500/15 text-red-300"]
};

export default function WaitingCustomersPage() {
  const toast = useAdminToast();
  const settings = useStoreSettings();
  // The API refuses these to the others; see permissions.ts.
  const level = getStoredUser()?.staffTier ?? "owner";
  const mayTell = level !== "viewer";
  const mayRemove = level === "owner" || level === "manager";
  const [status, setStatus] = useState<Status>("waiting");
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async (wanted: Status) => {
    setError("");
    try {
      setGroups((await apiFetch<{ groups: Group[] }>(`/api/stock-requests?status=${wanted}`)).data?.groups ?? []);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The list could not be loaded. Please try again."));
    }
  }, []);

  useEffect(() => {
    setGroups(null);
    void load(status);
  }, [load, status]);

  const act = async (person: Person, work: () => Promise<unknown>, done: string) => {
    setBusyId(person.id);
    try {
      await work();
      toast.success(done);
      await load(status);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setBusyId("");
    }
  };

  const move = (person: Person, to: Status) => act(person, () => apiFetch(`/api/stock-requests/${person.id}`, { method: "PATCH", body: JSON.stringify({ status: to }) }), to === "told" ? "Marked as told." : "Back on the waiting list.");
  const remove = async (person: Person) => {
    if (await ask({ title: `Remove ${person.name || person.phone} from this list?`, text: "You lose their phone number for this product, and you cannot undo this.", yes: "Remove", danger: true })) void act(person, () => apiFetch(`/api/stock-requests/${person.id}`, { method: "DELETE" }), "Removed.");
  };

  const messageFor = (group: Group, person: Person) =>
    `Hello ${person.name.split(/\s+/)[0] || "there"}, this is ${settings?.storeName || "our store"}. ${group.productName}${group.choice ? ` (${group.choice})` : ""} is back in stock. You can order it here: ${storefrontUrl(`/products/${group.slug}`)}`;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
          <header>
            <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white">Waiting for stock</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">These people wanted something that was sold out. When it is back, tell them: they are ready to buy.</p>
          </header>

          <div role="group" aria-label="Which customers to show" className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            {([["waiting", "Waiting"], ["told", "Already told"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={`min-h-11 rounded-lg px-5 text-sm font-semibold ${status === value ? "bg-emerald-500 text-zinc-950" : "text-zinc-300 hover:text-white"}`}>{label}</button>
            ))}
          </div>

          {error ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-900/60 bg-red-950/50 p-4 text-sm text-red-300">
              {error} <RowButton onClick={() => void load(status)}>Try again</RowButton>
            </div>
          ) : null}
          {!groups && !error ? <p className="py-16 text-center text-zinc-400">Loading…</p> : null}
          {groups && !groups.length ? (
            <p className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-16 text-center text-base leading-7 text-zinc-400">
              {status === "waiting" ? "Nobody is waiting now. When something is sold out, shoppers can leave their number on the product page." : "You have not told anybody yet."}
            </p>
          ) : null}

          {groups?.map((group) => {
            const [text, colours] = states[group.state](group.pieces);
            return (
              <section key={group.key} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                <div className="flex items-center gap-4 border-b border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {group.image ? <img src={group.image} alt="" className="h-16 w-14 shrink-0 rounded-lg object-cover" /> : null}
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-lg font-semibold text-white">{group.productId ? <Link href={`/products/${group.productId}`} className="hover:underline">{group.productName}</Link> : group.productName}</h2>
                    {group.choice ? <p className="text-sm text-zinc-300">{group.choice}</p> : null}
                    <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${colours}`}>{text}</span>
                  </div>
                  <p className="shrink-0 text-right text-sm text-zinc-400"><strong className="block text-2xl font-semibold text-white">{group.people.length}</strong>{group.people.length === 1 ? "person" : "people"}</p>
                </div>
                <ul className="divide-y divide-zinc-800">
                  {group.people.map((person) => {
                    const href = status === "waiting" && group.state === "ready" && settings ? whatsappLink(person.phone, { currency: settings.currency, text: messageFor(group, person) }) : "";
                    return (
                      <li key={person.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="min-w-0">
                          <p className="break-words font-semibold text-white">{person.name || "No name given"}</p>
                          <p className="text-sm text-zinc-400">
                            <a href={`tel:${person.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-8 items-center text-zinc-200 underline underline-offset-4">{person.phone}</a>
                            {person.toldAt ? `, told on ${day.format(new Date(person.toldAt))}` : `, asked on ${day.format(new Date(person.askedAt))}`}
                          </p>
                          {status === "waiting" && group.state === "ready" && settings && !href ? <p className="text-sm text-amber-300">This number does not work with WhatsApp. Please call instead.</p> : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {href && mayTell ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">Write on WhatsApp</a> : null}
                          {mayTell ? <RowButton disabled={busyId === person.id} onClick={() => void move(person, status === "waiting" ? "told" : "waiting")}>{status === "waiting" ? "Mark as told" : "Put back on the list"}</RowButton> : null}
                          {mayRemove ? <RowButton danger disabled={busyId === person.id} onClick={() => remove(person)}>Remove</RowButton> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
