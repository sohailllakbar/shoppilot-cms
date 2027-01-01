"use client";

import { inSentence, say, priceText, shopCountry } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { ListPage, Loading, PageHead, Problem } from "../components/listParts";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { examplePrice, here, isEasternHere } from "../lib/local";
import { Countries } from "./Countries";
import { countryNames } from "./countryGroups";
import type { DeliveryQuote, DeliverySettings, ShippingZone, ShippingZoneListResponse } from "./types";
import { ask } from "../components/AskWindow";

const emptyForm = {
  /** Cities at home, or other countries. */
  isAbroad: false,
  name: "",
  cities: "",
  countries: [] as string[],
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
const isAbroad = (zone: ShippingZone) => Boolean(zone.countries?.length);
const cityNames = (zone: ShippingZone) => zone.cities.map(titleCase).join(", ");
const blankIfZero = (value: number | null) => (value ? String(value) : "");

const formFromZone = (zone: ShippingZone): ZoneForm => ({
  isAbroad: isAbroad(zone),
  name: zone.name,
  cities: cityNames(zone),
  countries: zone.countries ?? [],
  fee: String(zone.baseShippingFee),
  freeFrom: blankIfZero(zone.freeShippingThreshold),
  days: zoneDays(zone),
  cashOnDelivery: zone.supportsCOD,
  isActive: zone.isActive,
  minOrder: blankIfZero(zone.minOrderAmount),
  maxOrder: blankIfZero(zone.maxOrderAmount),
  notes: zone.notes
});

/** An example for more than one country together. */
const farPlace = () => (isEasternHere() ? "Gulf" : "Europe");

const payloadFromForm = (form: ZoneForm) => ({
  name: form.name.trim(),
  cities: form.isAbroad ? [] : form.cities.split(/[,\n]/).map((city) => city.trim()).filter(Boolean),
  countries: form.isAbroad ? form.countries : [],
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
  if (payload.name.length < 2) return `Give this area a name, for example ${form.isAbroad ? farPlace() : here().cities[1]}.`;
  if (form.isAbroad && !payload.countries.length) return "Choose at least one country.";
  if (!form.isAbroad && !payload.cities.length) return "Write at least one city.";
  if (!form.fee.trim()) return "Write the delivery fee. Use 0 if delivery is always free there.";
  if ([payload.baseShippingFee, payload.freeShippingThreshold, payload.minOrderAmount, Number(form.maxOrder)].some((value) => !Number.isFinite(value) || value < 0)) return "Amounts must be numbers, 0 or more.";
  if (payload.maxOrderAmount && payload.maxOrderAmount < payload.minOrderAmount) return "The largest order must be more than the smallest order.";
  return "";
};

export default function ShippingPage() {
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [total, setTotal] = useState(0);
  const [allCountries, setAllCountries] = useState<string[]>([]);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [editing, setEditing] = useState<ShippingZone | null>(null);
  const [form, setForm] = useState<ZoneForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const toast = useAdminToast();
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const money = (value: number) => priceText(settings?.currencySymbol || "Rs", value);
  const update = <Field extends keyof ZoneForm>(field: Field, value: ZoneForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const loadZones = async () => {
    try {
      const response = await apiFetch<ShippingZoneListResponse>("/api/shipping/zones?limit=100&sortBy=name&sortOrder=asc");
      setZones(response.data?.zones ?? []);
      setTotal(response.data?.pagination.total ?? 0);
      setAllCountries(response.data?.countries ?? []);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Unable to load your delivery areas"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadZones();
    // Only used to explain what the other cities pay; the page works without it.
    void apiFetch<{ settings: DeliverySettings }>("/api/settings").then((response) => setSettings(response.data?.settings ?? null)).catch(() => undefined);
  }, []);

  const startCreate = (abroad = false) => {
    setEditing(null);
    setForm({ ...emptyForm, isAbroad: abroad, cashOnDelivery: !abroad });
    setFormError("");
  };

  const startEdit = (zone: ShippingZone) => {
    setEditing(zone);
    setForm(formFromZone(zone));
    setFormError("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveZone = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      toast.success(`${payload.name} saved. ${payload.isActive ? "Checkout uses it now." : "It is switched off, so checkout does not use it."}`);
      startCreate(form.isAbroad);
      await loadZones();
    } catch (saveError) {
      setFormError(getApiErrorMessage(saveError, "Unable to save this area"));
    } finally {
      setIsSaving(false);
    }
  };

  const changeZone = async (zone: ShippingZone, request: () => Promise<unknown>, done: string) => {
    setBusyId(zone._id);
    setError("");
    try {
      await request();
      if (editing?._id === zone._id) startCreate(isAbroad(zone));
      toast.success(done);
      await loadZones();
    } catch (changeError) {
      setError(getApiErrorMessage(changeError, "Unable to change this area"));
    } finally {
      setBusyId("");
    }
  };

  const toggleZone = (zone: ShippingZone) =>
    changeZone(
      zone,
      () => apiFetch(`/api/shipping/zones/${zone._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !zone.isActive }) }),
      zone.isActive ? `${zone.name} is off. ${isAbroad(zone) ? "People there cannot order now." : "These cities now pay the normal fee."}` : `${zone.name} is on. Checkout uses it now.`
    );

  const deleteZone = async (zone: ShippingZone) => {
    if (!(await ask({ title: `Delete "${zone.name}"?`, text: `${isAbroad(zone) ? "People in these countries cannot order from now on." : "Its cities pay the normal delivery fee from now on."} You cannot undo this.`, yes: "Delete", danger: true }))) return;
    void changeZone(zone, () => apiFetch(`/api/shipping/zones/${zone._id}`, { method: "DELETE" }), `${zone.name} deleted.`);
  };

  const storeFreeFrom = settings?.freeDeliveryThreshold ?? 0;
  const home = inSentence(settings?.country || "your country");
  const atHome = zones.filter((zone) => !isAbroad(zone));
  const abroad = zones.filter(isAbroad);
  const sentTo = [...new Set(abroad.filter((zone) => zone.isActive).flatMap((zone) => zone.countries ?? []))].sort((one, other) => one.localeCompare(other, "en"));
  const taken = new Set(abroad.filter((zone) => zone.isActive && zone._id !== editing?._id).flatMap((zone) => zone.countries ?? []));
  const breaksPromise = !form.isAbroad && storeFreeFrom > 0 && Number(form.freeFrom) > storeFreeFrom;
  /** Where the whole shop takes no cash at the door, no area has to say so. */
  const hasCash = settings?.cashOnDeliveryEnabled !== false;
  const hasBankTransfer = Boolean(settings?.bankTransferEnabled && settings.bankTransferDetails?.trim());

  return (
    <AuthGuard>
      <AdminLayout>
        <ListPage>
          <PageHead title="Delivery">
              Charge a different delivery fee in some cities, and choose the other countries you send to. Every other city in {home} pays the normal fee
              {settings ? <>: <strong className="font-semibold text-strong">{settings.deliveryFee ? money(settings.deliveryFee) : "free"}</strong>{storeFreeFrom && settings.deliveryFee ? `, free from ${money(storeFreeFrom)}` : ""}</> : null}.{" "}
              <Link href="/settings#delivery" className="font-semibold text-emerald-400 underline underline-offset-4">Change the normal fee</Link>
            </PageHead>

          {error ? <Problem>{error}</Problem> : null}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-6">
              {[{ title: `Cities in ${home}`, list: atHome, none: "No areas yet. All cities pay the normal delivery fee." }, { title: "Other countries", list: abroad, none: `You only send inside ${home}. Add an area for other countries, and people there can order too.` }].map(({ title, list, none }) => (
                <section key={title} aria-label={title} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                  <h2 className="border-b border-zinc-800 px-5 py-4 text-base font-semibold text-strong">{title}</h2>
                  {isLoading ? <div className="p-4"><Loading /></div> : null}
                  {!isLoading && !list.length && !error ? (
                    <div className="px-5 py-10 text-center">
                      <p className="text-sm leading-6 text-zinc-400">{none}</p>
                      {list === abroad ? <div className="mt-4"><RowButton onClick={() => { startCreate(true); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Send to other countries</RowButton></div> : null}
                    </div>
                  ) : null}
                  <ul className="divide-y divide-zinc-800">
                    {list.map((zone) => (
                      <li key={zone._id} className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-semibold text-strong">{zone.name}</h3>
                            <p className="mt-1 break-words text-sm leading-6 text-zinc-400">{isAbroad(zone) ? countryNames(zone.countries ?? []) : cityNames(zone)}</p>
                          </div>
                          <p className="shrink-0 text-lg font-semibold text-strong">{zone.baseShippingFee ? money(zone.baseShippingFee) : "Free"}</p>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-zinc-400">
                          {[
                            zone.baseShippingFee && (zone.freeShippingThreshold || (!isAbroad(zone) && storeFreeFrom)) ? `Free from ${money(zone.freeShippingThreshold || storeFreeFrom)}` : "",
                            !hasCash ? "" : zone.supportsCOD ? "Cash on delivery" : "No cash on delivery",
                            zoneDays(zone),
                            zone.minOrderAmount ? `Orders from ${money(zone.minOrderAmount)}` : "",
                            zone.maxOrderAmount ? `Orders up to ${money(zone.maxOrderAmount)}` : ""
                          ].filter(Boolean).join(" · ")}
                        </p>
                        {!zone.isActive ? <p className="mt-2 text-sm font-semibold text-amber-300">Switched off: {isAbroad(zone) ? "people there cannot order" : "these cities pay the normal fee"}</p> : null}
                        <div className="mt-4 flex flex-wrap gap-2">
                          <RowButton onClick={() => startEdit(zone)}>Edit</RowButton>
                          <RowButton disabled={busyId === zone._id} onClick={() => void toggleZone(zone)}>{zone.isActive ? "Switch off" : "Switch on"}</RowButton>
                          <RowButton danger disabled={busyId === zone._id} onClick={() => deleteZone(zone)}>Delete</RowButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {total > zones.length ? <p className="px-5 text-sm text-zinc-400">Showing the first {zones.length} of {total} areas.</p> : null}

              <DeliveryTester money={money} hasCash={hasCash} home={settings?.country || "Your country"} countries={sentTo} />
            </div>

            <section ref={formRef} aria-label={editing ? `Edit ${editing.name}` : "Add an area"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
              <h2 className="text-xl font-semibold text-strong">{editing ? `Edit ${editing.name}` : "Add an area"}</h2>
              <form className="mt-5 space-y-5" onSubmit={saveZone} noValidate>
                {editing ? null : (
                  <div role="radiogroup" aria-label="Where is it?" className="grid grid-cols-2 gap-2">
                    {[false, true].map((isOut) => (
                      <button key={String(isOut)} type="button" role="radio" aria-checked={form.isAbroad === isOut} onClick={() => setForm((current) => ({ ...current, isAbroad: isOut, cashOnDelivery: !isOut }))} className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${form.isAbroad === isOut ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>{isOut ? "Other countries" : `Cities in ${home}`}</button>
                    ))}
                  </div>
                )}
                <Input label="Name" hint="Only you see this name." value={form.name} onChange={(value) => update("name", value)} placeholder={form.isAbroad ? farPlace() : here().cities[1]} />
                {form.isAbroad ? (
                  <Countries value={form.countries} onChange={(countries) => update("countries", countries)} free={allCountries.filter((country) => !taken.has(country))} onGroup={(name) => setForm((current) => ({ ...current, name: current.name.trim() || name }))} />
                ) : <Area label="Cities" hint={`Put a comma between cities. Add other spellings too${shopCountry() === "Pakistan" ? ", for example Pindi" : ""}.`} value={form.cities} onChange={(value) => update("cities", value)} placeholder={shopCountry() === "Pakistan" ? "Karachi, Hyderabad" : here().cities.join(", ")} />}
                <Input label="Delivery fee" value={form.fee} onChange={(value) => update("fee", value)} numeric placeholder={String(examplePrice(150, 4))} />
                <Input label="Free delivery from" hint={form.isAbroad ? `Leave empty for no free delivery.${storeFreeFrom ? ` Your ${money(storeFreeFrom)} only counts in ${home}.` : ""}` : storeFreeFrom ? `Leave empty to use your normal amount, ${money(storeFreeFrom)}.` : "Leave empty for no free delivery."} value={form.freeFrom} onChange={(value) => update("freeFrom", value)} numeric />
                {breaksPromise ? (
                  <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
                    Your home page promises free delivery from {money(storeFreeFrom)}. Customers in these cities would only get it from {money(Number(form.freeFrom))}.
                  </p>
                ) : null}
                <Input label="Delivery time" hint="Customers see this at checkout." value={form.days} onChange={(value) => update("days", value)} placeholder={form.isAbroad ? "7-12 working days" : "2-4 working days"} />
                {hasCash ? <Toggle label="Cash on delivery" checked={form.cashOnDelivery} onChange={(value) => update("cashOnDelivery", value)} /> : null}
                {settings && hasCash && !form.cashOnDelivery && !hasBankTransfer ? (
                  <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
                    Customers {form.isAbroad ? "there" : "in these cities"} could not order at all, because cash is your only way to pay. Add{" "}
                    <Link href="/settings#commerce" className="font-semibold underline underline-offset-4">bank transfer</Link> first.
                  </p>
                ) : null}
                {form.isAbroad ? <p className="text-sm leading-6 text-zinc-400">{say(`Ask your courier first. Not every courier goes everywhere,${hasCash ? " most of them do not collect cash in another country," : ""} and the customer may have to pay import tax there.`)}</p> : null}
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
                  {editing ? <button type="button" onClick={() => startCreate(form.isAbroad)} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button> : null}
                </div>
              </form>
            </section>
          </div>
        </ListPage>
      </AdminLayout>
    </AuthGuard>
  );
}

/** `countries`: the other ones that the shop sends to now. */
function DeliveryTester({ money, hasCash, home, countries }: { money: (value: number) => string; hasCash: boolean; home: string; countries: string[] }) {
  const [chosen, setChosen] = useState("");
  const country = countries.includes(chosen) ? chosen : "";
  const [city, setCity] = useState("");
  const [amount, setAmount] = useState(String(examplePrice(2500, 40)));
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState("");

  const check = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!country && !city.trim()) return setResult("Write a city first.");
    setIsChecking(true);
    try {
      const response = await apiFetch<{ quote: DeliveryQuote }>("/api/shipping/quote", { method: "POST", body: JSON.stringify({ country: country || undefined, city: country ? undefined : city.trim(), subtotal: Number(amount) || 0 }) });
      const quote = response.data?.quote;
      if (!quote) return setResult("Unable to check this place.");
      setResult(quote.problem || [
        `${quote.fee ? `Delivery costs ${money(quote.fee)}` : "Delivery is free"} (${quote.zoneName ?? "normal fee"}).`,
        quote.fee && quote.freeFrom ? `Free from ${money(quote.freeFrom)}.` : "",
        quote.cashOnDelivery || !hasCash ? "" : "No cash on delivery.",
        quote.estimatedDays ? `Time: ${quote.estimatedDays}.` : ""
      ].filter(Boolean).join(" "));
    } catch (checkError) {
      setResult(getApiErrorMessage(checkError, "Unable to check this place."));
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
      <h2 className="text-lg font-semibold text-strong">Check what a customer pays</h2>
      <form onSubmit={check} className={`mt-4 grid items-end gap-3 ${countries.length && !country ? "sm:grid-cols-2" : "sm:grid-cols-[minmax(0,1fr)_160px_auto]"}`}>
        {countries.length ? <Select label="Country" value={country} onChange={(value) => { setChosen(value); setResult(""); }} options={[["", home], ...countries.map((name): [string, string] => [name, name])]} /> : null}
        {country ? null : <Input label="City" value={city} onChange={setCity} placeholder={here().cities[0]} />}
        <Input label="Order amount" value={amount} onChange={setAmount} numeric />
        <button type="submit" disabled={isChecking} className="min-h-12 rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-strong transition hover:border-strong disabled:opacity-50">{isChecking ? "Checking..." : "Check"}</button>
      </form>
      {result ? <p role="status" className="mt-4 text-base leading-7 text-zinc-200">{result}</p> : null}
    </section>
  );
}
