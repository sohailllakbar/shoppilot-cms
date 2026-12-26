"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import useSWR from "swr";
import { AdminLayout } from "../components/AdminLayout";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { DateInput, Input, RowButton, Select } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getToken } from "../lib/auth";
import { toStoreDay } from "../lib/storeDay";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import type { Sale, SalePreview, SaleScope } from "./types";

type Named = { _id: string; name: string; sourceType?: string };

const emptyForm = { name: "", percent: "20", scope: "all" as SaleScope, target: "", startDate: "", endDate: "" };
type SaleForm = typeof emptyForm;

const quickPercents = ["10", "20", "30", "50"];

const problemOf = (form: SaleForm) => {
  const percent = Number(form.percent);
  if (!Number.isInteger(percent) || percent < 1 || percent > 90) return "Write how many percent, from 1 to 90.";
  if (form.scope !== "all" && !form.target) return form.scope === "category" ? "Choose the category." : "Choose the collection.";
  if (form.startDate && form.endDate && form.endDate < form.startDate) return "The last day must be after the first day.";
  return "";
};

export default function SalesPage() {
  const { formatMoney } = useMoney();
  const timeZone = useStoreSettings()?.timezone;
  const [form, setForm] = useState<SaleForm>(emptyForm);
  const [editing, setEditing] = useState<Sale | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const token = getToken();
  const sales = useSWR(["/api/sales", token], async ([path]) => (await apiFetch<{ sales: Sale[] }>(path)).data?.sales ?? []);
  const categories = useSWR(["/api/categories?page=1&limit=100", token], async ([path]) => (await apiFetch<{ items: Named[] }>(path)).data?.items ?? []);
  const collections = useSWR(["/api/collections?page=1&limit=100", token], async ([path]) =>
    // A collection of what is on sale cannot also decide what goes on sale.
    ((await apiFetch<{ collections: Named[] }>(path)).data?.collections ?? []).filter((collection) => collection.sourceType !== "sale")
  );
  const choices = (form.scope === "category" ? categories.data : collections.data) ?? [];
  const targetName = form.scope === "all" ? "" : choices.find((choice) => choice._id === form.target)?.name ?? "";
  const usualName = `Sale on ${targetName || "everything"}`;
  const today = toStoreDay(new Date().toISOString(), timeZone);
  const startsLater = form.startDate > today;
  const isOnlyChange = editing !== null && editing.status !== "ended";

  const day = (value: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${toStoreDay(value, timeZone)}T12:00:00`));
  const update = (patch: Partial<SaleForm>) => setForm((current) => ({ ...current, ...patch }));

  const showForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const startNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
  };

  const startEdit = (sale: Sale) => {
    // An old sale runs again with new days.
    const days = sale.status === "ended" ? { startDate: "", endDate: "" } : { startDate: toStoreDay(sale.startDate, timeZone), endDate: toStoreDay(sale.endDate, timeZone) };
    setEditing(sale);
    setForm({ name: sale.name, percent: String(sale.percent), scope: sale.scope, target: sale.target ?? "", ...days });
    setFormError("");
    setMessage("");
    showForm();
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const problem = problemOf(form);
    setFormError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const body = { name: form.name.trim() || usualName, percent: Number(form.percent), scope: form.scope, target: form.scope === "all" ? null : form.target, startDate: form.startDate || null, endDate: form.endDate || null, ...(isOnlyChange ? {} : { isActive: true }) };
      await apiFetch(editing ? `/api/sales/${editing._id}` : "/api/sales", { method: editing ? "PATCH" : "POST", body: JSON.stringify(body) });
      setMessage(isOnlyChange ? `"${body.name}" was changed.` : startsLater ? `"${body.name}" is planned. It starts by itself.` : `"${body.name}" has started. Your store shows the new prices now.`);
      startNew();
      await sales.mutate();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setFormError(getApiErrorMessage(cause, "This sale could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const change = async (sale: Sale, request: () => Promise<unknown>, done: string) => {
    setBusyId(sale._id);
    setMessage("");
    setError("");
    try {
      await request();
      if (editing?._id === sale._id) startNew();
      setMessage(done);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This sale could not be changed. Please try again."));
    } finally {
      await sales.mutate();
      setBusyId("");
    }
  };

  const setActive = (sale: Sale, isActive: boolean) =>
    change(sale, () => apiFetch(`/api/sales/${sale._id}`, { method: "PATCH", body: JSON.stringify({ isActive }) }), isActive ? `"${sale.name}" is on again.` : `"${sale.name}" is off. The old prices are back.`);

  const remove = async (sale: Sale) => {
    if (!(await ask({ title: `Delete "${sale.name}"?`, text: sale.status === "running" ? "The sale ends now, and the old prices come back." : "It is taken out of this list. No price changes.", yes: "Delete", danger: true }))) return;
    void change(sale, () => apiFetch(`/api/sales/${sale._id}`, { method: "DELETE" }), `"${sale.name}" was deleted.`);
  };

  const loadProblem = sales.error ? getApiErrorMessage(sales.error, "Your sales could not be loaded. Please reload the page.") : "";

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Sales</h1>
              <p className="mt-3 max-w-3xl text-base leading-7 text-zinc-400">Make many products cheaper at once. When the sale is over, the old prices come back by themselves.</p>
            </div>
            <button type="button" onClick={() => { startNew(); showForm(); }} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:w-auto lg:hidden">New sale</button>
          </header>

          {message ? <p role="status" className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-400">{message}</p> : null}
          {error || loadProblem ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error || loadProblem}</p> : null}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
            <section aria-label="Your sales" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
              {sales.isLoading ? <p className="px-5 py-14 text-center text-sm text-zinc-400">Loading your sales...</p> : null}
              {sales.data?.length === 0 ? <p className="px-5 py-14 text-center text-sm leading-6 text-zinc-400">No sales yet. Start your first one, for example 20% off for Eid.</p> : null}
              <ul className="divide-y divide-zinc-800">
                {sales.data?.map((sale) => <SaleRow key={sale._id} sale={sale} day={day} isBusy={busyId === sale._id} onEdit={() => startEdit(sale)} onSwitch={() => void setActive(sale, !sale.isActive)} onDelete={() => void remove(sale)} />)}
              </ul>
            </section>

            <section ref={formRef} aria-label={editing ? `Change ${editing.name}` : "New sale"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              <h2 className="break-words text-xl font-semibold text-white">{editing ? `Change "${editing.name}"` : "New sale"}</h2>
              <form className="mt-5 space-y-5" onSubmit={save} noValidate>
                <div>
                  <Input label="Percent off" value={form.percent} onChange={(percent) => update({ percent })} numeric placeholder="20" />
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {quickPercents.map((percent) => (
                      <button key={percent} type="button" aria-pressed={form.percent === percent} onClick={() => update({ percent })} className={`min-h-11 rounded-xl border text-sm font-semibold transition ${form.percent === percent ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>{percent}%</button>
                    ))}
                  </div>
                </div>
                <Select label="On what?" value={form.scope} onChange={(scope) => update({ scope: scope as SaleScope, target: "" })} options={[["all", "Everything in the store"], ["category", "One category"], ["collection", "One collection"]]} />
                {form.scope === "all" ? null : (
                  <Select label={form.scope === "category" ? "Category" : "Collection"} hint={form.scope === "collection" ? "To choose single products, make a collection with them first." : undefined} value={form.target} onChange={(target) => update({ target })} options={[["", "Choose one"], ...choices.map((choice): [string, string] => [choice._id, choice.name])]} />
                )}
                <div className="grid grid-cols-2 gap-3">
                  <DateInput label="First day" value={form.startDate} onChange={(startDate) => update({ startDate })} />
                  <DateInput label="Last day" min={form.startDate || today} value={form.endDate} onChange={(endDate) => update({ endDate })} />
                </div>
                <p className="!mt-1.5 text-sm leading-6 text-zinc-400">No first day: it starts now. It ends at midnight after the last day, or when you switch it off.</p>
                <Input label="Name" hint="Only you see it." value={form.name} onChange={(name) => update({ name })} placeholder={usualName} />
                <Preview form={form} token={token} formatMoney={formatMoney} />
                {formError ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{formError}</p> : null}
                <div className="flex gap-3">
                  <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">
                    {isSaving ? "Changing the prices..." : isOnlyChange ? "Save changes" : startsLater ? "Plan this sale" : "Start this sale now"}
                  </button>
                  {editing ? <button type="button" onClick={startNew} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button> : null}
                </div>
              </form>
            </section>
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

const products = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

function SaleRow({ sale, day, isBusy, onEdit, onSwitch, onDelete }: { sale: Sale; day: (value: string) => string; isBusy: boolean; onEdit: () => void; onSwitch: () => void; onDelete: () => void }) {
  const isGone = sale.scope !== "all" && !sale.targetName;
  const state = {
    running: { text: isGone ? `Nothing is on sale: the ${sale.scope} was deleted` : sale.endDate ? `Running until ${day(sale.endDate)}` : "Running until you switch it off", color: isGone ? "text-amber-300" : "text-emerald-400" },
    scheduled: { text: sale.startDate ? `Starts on ${day(sale.startDate)}${sale.endDate ? `, until ${day(sale.endDate)}` : ""}` : "", color: "text-sky-300" },
    ended: { text: sale.endDate ? `Ended on ${day(sale.endDate)}` : "Ended", color: "text-zinc-400" },
    off: { text: "Switched off", color: "text-amber-300" }
  }[sale.status];

  return (
    <li className="p-5">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 break-words text-lg font-semibold text-white">{sale.name}</h2>
        <p className="shrink-0 text-lg font-semibold text-white">{sale.percent}% off</p>
      </div>
      <p className="mt-2 text-sm leading-6 text-zinc-400">
        {[sale.scope === "all" ? "Everything" : sale.targetName, sale.status === "ended" || isGone ? "" : products(sale.productCount)].filter(Boolean).join(" · ")}
      </p>
      <p className={`mt-2 text-sm font-semibold ${state.color}`}>{state.text}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <RowButton onClick={onEdit}>{sale.status === "ended" ? "Run it again" : "Edit"}</RowButton>
        {sale.status === "ended" ? null : <RowButton disabled={isBusy} onClick={onSwitch}>{isBusy ? "One moment..." : sale.status === "running" ? "End it now" : sale.isActive ? "Switch off" : "Switch on"}</RowButton>}
        <RowButton danger disabled={isBusy} onClick={onDelete}>Delete</RowButton>
      </div>
    </li>
  );
}

/** What will happen, in real products and prices, before anything changes. */
function Preview({ form, token, formatMoney }: { form: SaleForm; token: string | null; formatMoney: (value: number) => string }) {
  const [wanted, setWanted] = useState(form);
  useEffect(() => {
    const timer = window.setTimeout(() => setWanted(form), 300);
    return () => window.clearTimeout(timer);
  }, [form]);

  const { percent, scope, target } = wanted;
  const canLook = !problemOf({ ...wanted, startDate: "", endDate: "" });
  const { data } = useSWR(
    canLook ? ["/api/sales/preview", token, percent, scope, target] : null,
    async ([path]) => (await apiFetch<SalePreview>(path, { method: "POST", body: JSON.stringify({ percent: Number(percent), scope, target: scope === "all" ? null : target }) })).data ?? null,
    { keepPreviousData: true }
  );
  if (!canLook || !data) return null;
  const cheaper = data.productCount - data.cheaperAlready;

  return (
    <div role="status" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="text-sm font-semibold leading-6 text-white">{cheaper ? `${products(cheaper)} ${cheaper === 1 ? "gets" : "get"} cheaper` : data.productCount ? "Nothing changes: all prices are lower already" : "There are no products here"}</p>
      {data.examples.length ? (
        <ul className="mt-3 space-y-2">
          {data.examples.map((example) => (
            <li key={example.id} className="flex items-center gap-3 text-sm">
              <span className="h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-zinc-800">{example.image ? <img src={example.image} alt="" className="h-full w-full object-cover" /> : null}</span>
              <span className="min-w-0 flex-1 truncate text-zinc-300">{example.name}</span>
              <span className="shrink-0 text-right"><s className="mr-2 text-zinc-500">{formatMoney(example.price)}</s><b className="font-semibold text-emerald-300">{formatMoney(example.salePrice)}</b></span>
            </li>
          ))}
        </ul>
      ) : null}
      {data.cheaperAlready && cheaper ? <p className="mt-3 text-sm leading-6 text-zinc-400">{data.cheaperAlready === 1 ? "1 product keeps its own sale price, because it is lower." : `${data.cheaperAlready} products keep their own sale price, because it is lower.`}</p> : null}
    </div>
  );
}
