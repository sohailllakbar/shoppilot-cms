"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { DeliveryQuote, DeliverySettings, ShippingZone, ShippingZoneListResponse } from "./types";

const emptyForm = {
  name: "",
  cities: "",
  fee: "",
  freeFrom: "",
  days: "",
  cashOnDelivery: true,
  isActive: true,
  minOrder: "",
  maxOrder: "",
  notes: ""
};

type ZoneForm = typeof emptyForm;

const zoneDays = (zone: ShippingZone) =>
  zone.estimatedDeliveryDays || (zone.maxDeliveryDays > 0 ? `${zone.minDeliveryDays}-${zone.maxDeliveryDays} days` : "");
const titleCase = (value: string) => value.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
const cityNames = (zone: ShippingZone) => zone.cities.map(titleCase).join(", ");
const blankIfZero = (value: number | null) => (value ? String(value) : "");

const formFromZone = (zone: ShippingZone): ZoneForm => ({
  name: zone.name,
  cities: cityNames(zone),
  fee: String(zone.baseShippingFee),
  freeFrom: blankIfZero(zone.freeShippingThreshold),
  days: zoneDays(zone),
  cashOnDelivery: zone.supportsCOD,
  isActive: zone.isActive,
  minOrder: blankIfZero(zone.minOrderAmount),
  maxOrder: blankIfZero(zone.maxOrderAmount),
  notes: zone.notes
});

const payloadFromForm = (form: ZoneForm) => ({
  name: form.name.trim(),
  cities: form.cities.split(/[,\n]/).map((city) => city.trim()).filter(Boolean),
  baseShippingFee: Number(form.fee),
  freeShippingThreshold: Number(form.freeFrom),
  estimatedDeliveryDays: form.days.trim(),
  supportsCOD: form.cashOnDelivery,
  isActive: form.isActive,
  minOrderAmount: Number(form.minOrder),
  maxOrderAmount: Number(form.maxOrder) || null,
  notes: form.notes.trim()
});

const formProblem = (form: ZoneForm) => {
  const payload = payloadFromForm(form);
  if (payload.name.length < 2) return "Give this area a name, for example Karachi.";
  if (!payload.cities.length) return "Write at least one city.";
  if (!form.fee.trim()) return "Write the delivery fee. Use 0 if delivery is always free there.";
  if ([payload.baseShippingFee, payload.freeShippingThreshold, payload.minOrderAmount, Number(form.maxOrder)].some((value) => !Number.isFinite(value) || value < 0)) return "Amounts must be numbers, 0 or more.";
  if (payload.maxOrderAmount && payload.maxOrderAmount < payload.minOrderAmount) return "The largest order must be more than the smallest order.";
  return "";
};

export default function ShippingPage() {
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [total, setTotal] = useState(0);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [editing, setEditing] = useState<ShippingZone | null>(null);
  const [form, setForm] = useState<ZoneForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const money = (value: number) => `${settings?.currencySymbol || "Rs"} ${new Intl.NumberFormat("en-PK").format(value)}`;
  const update = <Field extends keyof ZoneForm>(field: Field, value: ZoneForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const loadZones = async () => {
    try {
      const response = await apiFetch<ShippingZoneListResponse>("/api/shipping/zones?limit=100&sortBy=name&sortOrder=asc");
      setZones(response.data?.zones ?? []);
      setTotal(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your delivery areas");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadZones();
    // Only used to explain what the other cities pay; the page works without it.
    void apiFetch<{ settings: DeliverySettings }>("/api/settings").then((response) => setSettings(response.data?.settings ?? null)).catch(() => undefined);
  }, []);

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
  };

  const startEdit = (zone: ShippingZone) => {
    setEditing(zone);
    setForm(formFromZone(zone));
    setFormError("");
    setMessage("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveZone = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const problem = formProblem(form);
    setFormError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const payload = payloadFromForm(form);
      if (editing) {
        await apiFetch(`/api/shipping/zones/${editing._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        // A name written only in Urdu gives no web-safe letters, so the time makes one.
        const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `area-${Date.now()}`;
        await apiFetch("/api/shipping/zones", { method: "POST", body: JSON.stringify({ ...payload, slug }) });
      }
      setMessage(`${payload.name} saved. ${payload.isActive ? "Checkout uses it now." : "It is switched off, so checkout does not use it."}`);
      startCreate();
      await loadZones();
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Unable to save this area");
    } finally {
      setIsSaving(false);
    }
  };

  const changeZone = async (zone: ShippingZone, request: () => Promise<unknown>, done: string) => {
    setBusyId(zone._id);
    setMessage("");
    setError("");
    try {
      await request();
      if (editing?._id === zone._id) startCreate();
      setMessage(done);
      await loadZones();
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : "Unable to change this area");
    } finally {
      setBusyId("");
    }
  };

  const toggleZone = (zone: ShippingZone) =>
    changeZone(
      zone,
      () => apiFetch(`/api/shipping/zones/${zone._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !zone.isActive }) }),
      zone.isActive ? `${zone.name} is off. These cities now pay the normal fee.` : `${zone.name} is on. Checkout uses it now.`
    );

  const deleteZone = (zone: ShippingZone) => {
    if (!window.confirm(`Delete "${zone.name}"? Its cities will pay the normal delivery fee.`)) return;
    void changeZone(zone, () => apiFetch(`/api/shipping/zones/${zone._id}`, { method: "DELETE" }), `${zone.name} deleted.`);
  };

  const storeFreeFrom = settings?.freeDeliveryThreshold ?? 0;
  const breaksPromise = storeFreeFrom > 0 && Number(form.freeFrom) > storeFreeFrom;
  const hasBankTransfer = Boolean(settings?.bankTransferEnabled && settings.bankTransferDetails?.trim());

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Delivery by city</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-zinc-400">
              Charge a different delivery fee in some cities. Every other city pays the normal fee
              {settings ? <>: <strong className="font-semibold text-white">{settings.deliveryFee ? money(settings.deliveryFee) : "free"}</strong>{storeFreeFrom && settings.deliveryFee ? `, free from ${money(storeFreeFrom)}` : ""}</> : null}.{" "}
              <Link href="/settings#commerce" className="font-semibold text-emerald-400 underline underline-offset-4">Change the normal fee</Link>
            </p>
          </header>

          {message ? <p role="status" className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-400">{message}</p> : null}
          {error ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-6">
              <section aria-label="Your delivery areas" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                {isLoading ? <p className="px-5 py-14 text-center text-sm text-zinc-400">Loading your delivery areas...</p> : null}
                {!isLoading && !zones.length ? (
                  <p className="px-5 py-14 text-center text-sm leading-6 text-zinc-400">No areas yet. All cities pay the normal delivery fee.</p>
                ) : null}
                <ul className="divide-y divide-zinc-800">
                  {zones.map((zone) => (
                    <li key={zone._id} className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h2 className="break-words text-lg font-semibold text-white">{zone.name}</h2>
                          <p className="mt-1 break-words text-sm leading-6 text-zinc-400">{cityNames(zone)}</p>
                        </div>
                        <p className="shrink-0 text-lg font-semibold text-white">{zone.baseShippingFee ? money(zone.baseShippingFee) : "Free"}</p>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">
                        {[
                          zone.baseShippingFee && (zone.freeShippingThreshold || storeFreeFrom) ? `Free from ${money(zone.freeShippingThreshold || storeFreeFrom)}` : "",
                          zone.supportsCOD ? "Cash on delivery" : "No cash on delivery",
                          zoneDays(zone),
                          zone.minOrderAmount ? `Orders from ${money(zone.minOrderAmount)}` : "",
                          zone.maxOrderAmount ? `Orders up to ${money(zone.maxOrderAmount)}` : ""
                        ].filter(Boolean).join(" · ")}
                      </p>
                      {!zone.isActive ? <p className="mt-2 text-sm font-semibold text-amber-300">Switched off: these cities pay the normal fee</p> : null}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <RowButton onClick={() => startEdit(zone)}>Edit</RowButton>
                        <RowButton disabled={busyId === zone._id} onClick={() => void toggleZone(zone)}>{zone.isActive ? "Switch off" : "Switch on"}</RowButton>
                        <RowButton danger disabled={busyId === zone._id} onClick={() => deleteZone(zone)}>Delete</RowButton>
                      </div>
                    </li>
                  ))}
                </ul>
                {total > zones.length ? <p className="border-t border-zinc-800 px-5 py-4 text-sm text-zinc-400">Showing the first {zones.length} of {total} areas.</p> : null}
              </section>

              <DeliveryTester money={money} />
            </div>

            <section ref={formRef} aria-label={editing ? `Edit ${editing.name}` : "Add an area"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24">
              <h2 className="text-xl font-semibold text-white">{editing ? `Edit ${editing.name}` : "Add an area"}</h2>
              <form className="mt-5 space-y-5" onSubmit={saveZone} noValidate>
                <Input label="Name" hint="Only you see this name." value={form.name} onChange={(value) => update("name", value)} placeholder="Karachi" />
                <Area label="Cities" hint="Put a comma between cities. Add other spellings too, for example Pindi." value={form.cities} onChange={(value) => update("cities", value)} placeholder="Karachi, Hyderabad" />
                <Input label="Delivery fee" value={form.fee} onChange={(value) => update("fee", value)} numeric placeholder="150" />
                <Input label="Free delivery from" hint={storeFreeFrom ? `Leave empty to use your normal amount, ${money(storeFreeFrom)}.` : "Leave empty for no free delivery."} value={form.freeFrom} onChange={(value) => update("freeFrom", value)} numeric />
                {breaksPromise ? (
                  <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
                    Your home page promises free delivery from {money(storeFreeFrom)}. Customers in these cities would only get it from {money(Number(form.freeFrom))}.
                  </p>
                ) : null}
                <Input label="Delivery time" hint="Customers see this at checkout." value={form.days} onChange={(value) => update("days", value)} placeholder="2-4 working days" />
                <Toggle label="Cash on delivery" checked={form.cashOnDelivery} onChange={(value) => update("cashOnDelivery", value)} />
                {settings && !form.cashOnDelivery && !hasBankTransfer ? (
                  <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
                    Customers in these cities could not order at all, because cash is your only way to pay. Add{" "}
                    <Link href="/settings#commerce" className="font-semibold underline underline-offset-4">bank transfer</Link> first.
                  </p>
                ) : null}
                <Toggle label="Use this area at checkout" checked={form.isActive} onChange={(value) => update("isActive", value)} />
                <details className="group rounded-2xl border border-zinc-800">
                  <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">Order limits and notes</summary>
                  <div className="space-y-5 border-t border-zinc-800 p-4">
                    <Input label="Smallest order" hint="Empty means no limit." value={form.minOrder} onChange={(value) => update("minOrder", value)} numeric />
                    <Input label="Largest order" hint="Empty means no limit." value={form.maxOrder} onChange={(value) => update("maxOrder", value)} numeric />
                    <Area label="Notes for you" value={form.notes} onChange={(value) => update("notes", value)} />
                  </div>
                </details>
                {formError ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{formError}</p> : null}
                <div className="flex gap-3">
                  <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">
                    {isSaving ? "Saving..." : editing ? "Save changes" : "Add area"}
                  </button>
                  {editing ? <button type="button" onClick={startCreate} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button> : null}
                </div>
              </form>
            </section>
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function DeliveryTester({ money }: { money: (value: number) => string }) {
  const [city, setCity] = useState("");
  const [amount, setAmount] = useState("2500");
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState("");

  const check = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!city.trim()) return setResult("Write a city first.");
    setIsChecking(true);
    try {
      const response = await apiFetch<{ quote: DeliveryQuote }>("/api/shipping/quote", { method: "POST", body: JSON.stringify({ city: city.trim(), subtotal: Number(amount) || 0 }) });
      const quote = response.data?.quote;
      if (!quote) return setResult("Unable to check this city.");
      setResult(quote.problem || [
        `${quote.fee ? `Delivery costs ${money(quote.fee)}` : "Delivery is free"} (${quote.zoneName ?? "normal fee"}).`,
        quote.fee && quote.freeFrom ? `Free from ${money(quote.freeFrom)}.` : "",
        quote.cashOnDelivery ? "" : "No cash on delivery.",
        quote.estimatedDays ? `Time: ${quote.estimatedDays}.` : ""
      ].filter(Boolean).join(" "));
    } catch (checkError) {
      setResult(checkError instanceof Error ? checkError.message : "Unable to check this city.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
      <h2 className="text-lg font-semibold text-white">Check what a customer pays</h2>
      <form onSubmit={check} className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
        <Input label="City" value={city} onChange={setCity} placeholder="Lahore" />
        <Input label="Order amount" value={amount} onChange={setAmount} numeric />
        <button type="submit" disabled={isChecking} className="min-h-12 rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-white transition hover:border-white disabled:opacity-50">{isChecking ? "Checking..." : "Check"}</button>
      </form>
      {result ? <p role="status" className="mt-4 text-base leading-7 text-zinc-200">{result}</p> : null}
    </section>
  );
}

function RowButton({ children, onClick, disabled = false, danger = false }: { children: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${danger ? "border-red-900/70 text-red-400 hover:border-red-600 hover:text-white" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>
      {children}
    </button>
  );
}

const controlClass = "w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm";

function Input({ label, hint, value, onChange, placeholder, numeric = false }: { label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; numeric?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input value={value} placeholder={placeholder} inputMode={numeric ? "decimal" : undefined} onChange={(event) => onChange(numeric ? event.target.value.replace(/[^\d.]/g, "") : event.target.value)} className={`h-12 ${controlClass}`} />
      {hint ? <span className="mt-1.5 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

function Area({ label, hint, value, onChange, placeholder }: { label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea value={value} placeholder={placeholder} rows={3} onChange={(event) => onChange(event.target.value)} className={`py-3 leading-6 ${controlClass}`} />
      {hint ? <span className="mt-1.5 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-zinc-200">
      <span>{label}</span>
      <span className="relative">
        <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span className={`block h-7 w-12 rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-zinc-950 ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
          <span className={`block h-6 w-6 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
        </span>
      </span>
    </label>
  );
}
