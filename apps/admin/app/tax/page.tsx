"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { ListPage, Loading, PageHead, Problem } from "../components/listParts";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { habitsOf, inSentence, priceText, taxComesOnTop } from "@shoppilot/shared";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { examplePrice, paysAtTheDoorHere } from "../lib/local";
import type { TaxListResponse, TaxQuote, TaxRegion, TaxRule, TaxSettings } from "./types";
import { ask } from "../components/AskWindow";

const emptyForm = {
  name: "",
  kind: "percentage" as TaxRule["calculationType"],
  amount: "",
  isIncluded: false,
  appliesTo: "order",
  /** In small letters, as it is kept. */
  country: "",
  /** The short name of a state, such as "NY". */
  region: "",
  city: "",
  payment: "",
  minOrder: "",
  notes: "",
  isActive: true
};

type TaxForm = typeof emptyForm;

const paymentLabels: Record<string, string> = { cod: "Cash on delivery", bank_transfer: "Bank transfer" };
const titleCase = (value: string) => value.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
const ruleName = (rule: TaxRule) => rule.label || rule.name;

/** Rules made on the old page can hold several payment methods, or chosen products. They stay as they are unless changed here. */
const isSpecialTarget = (appliesTo: string) => appliesTo === "specific_products" || appliesTo === "categories";
const paymentValue = (rule: TaxRule) => (rule.paymentMethods.length > 1 ? "several" : rule.paymentMethods[0] ?? "");

const formFromRule = (rule: TaxRule): TaxForm => ({
  name: ruleName(rule),
  kind: rule.calculationType,
  amount: String(rule.calculationType === "percentage" ? rule.rate : rule.fixedAmount),
  isIncluded: rule.priceMode === "inclusive",
  appliesTo: rule.appliesTo === "shipping" || isSpecialTarget(rule.appliesTo) ? rule.appliesTo : "order",
  country: rule.country ?? "",
  region: rule.province,
  city: titleCase(rule.city),
  payment: paymentValue(rule),
  minOrder: rule.minOrderAmount ? String(rule.minOrderAmount) : "",
  notes: rule.notes,
  isActive: rule.isActive
});

const payloadFromForm = (form: TaxForm) => ({
  name: form.name.trim(),
  label: form.name.trim(),
  calculationType: form.kind,
  feeType: form.kind === "percentage" ? "tax" : "fee",
  ruleType: form.kind === "percentage" ? "tax" : "other_fee",
  priceMode: form.isIncluded ? "inclusive" : "exclusive",
  ...(form.kind === "percentage" ? { rate: Number(form.amount) } : { fixedAmount: Number(form.amount) }),
  appliesTo: form.kind === "fixed" && form.appliesTo === "shipping" ? "order" : form.appliesTo,
  country: form.country,
  province: form.region,
  city: form.city.trim(),
  ...(form.payment === "several" ? {} : { paymentMethods: form.payment ? [form.payment] : [] }),
  minOrderAmount: Number(form.minOrder),
  notes: form.notes.trim(),
  isActive: form.isActive
});

const formProblem = (form: TaxForm, example: string) => {
  if (form.name.trim().length < 2) return `Write the name customers will see, for example ${example}.`;
  const amount = Number(form.amount);
  if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) return form.kind === "percentage" ? "Write the percent, for example 5." : "Write the amount, for example 50.";
  if (form.kind === "percentage" && amount > 100) return "The percent cannot be more than 100.";
  if (!Number.isFinite(Number(form.minOrder))) return "The smallest order must be a number.";
  return "";
};

/** Why an active rule does nothing at checkout right now. */
const idleReason = (rule: TaxRule, region: TaxRegion | null) => {
  const now = Date.now();
  if (rule.endsAt && new Date(rule.endsAt).getTime() < now) return "Finished: its end date has passed.";
  if (rule.startsAt && new Date(rule.startsAt).getTime() > now) return "Not started: its start date is in the future.";
  if (rule.province && !rule.city && !region) return "Not used: it is for a whole province, but checkout asks only for the city.";
  return "";
};

export default function TaxPage() {
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [total, setTotal] = useState(0);
  const [settings, setSettings] = useState<TaxSettings | null>(null);
  const [region, setRegion] = useState<TaxRegion | null>(null);
  const [sentTo, setSentTo] = useState<string[]>([]);
  const [editing, setEditing] = useState<TaxRule | null>(null);
  const [form, setForm] = useState<TaxForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const toast = useAdminToast();
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const isTaxOn = settings?.taxEnabled === true;
  /** Where nobody can pay at the door there is nothing to choose, as long as no older rule asks for it. */
  const hasCash = settings?.cashOnDeliveryEnabled !== false;
  const money = (value: number) => priceText(settings?.currencySymbol || "Rs", value);
  const update = <Field extends keyof TaxForm>(field: Field, value: TaxForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const home = settings?.country ?? "";
  /** The shop's own country first. With one there is nothing to choose. */
  const countries = [home, ...sentTo].filter(Boolean);
  const countryOf = (kept: string) => countries.find((country) => country.toLowerCase() === kept) ?? titleCase(kept);
  const isElsewhere = Boolean(form.country) && form.country !== home.toLowerCase();
  const regionName = (kept: string) => region?.choices.find(([name]) => name.toLowerCase() === kept.toLowerCase())?.[1] ?? titleCase(kept);
  /** "state", in the middle of a sentence. */
  const regionWord = region?.label.toLowerCase() ?? "state";
  const { tax: taxName } = habitsOf(home);
  const newForm = (): TaxForm => ({ ...emptyForm, isIncluded: Boolean(home) && home !== "Pakistan" && !taxComesOnTop(home) });

  const describe = (rule: TaxRule) => [
    rule.priceMode === "inclusive" ? "Already in your prices" : "Added to the total",
    rule.appliesTo === "shipping" ? "On the delivery fee" : isSpecialTarget(rule.appliesTo) ? "Only some products" : "",
    rule.city ? `Only ${titleCase(rule.city)}${rule.province ? `, ${regionName(rule.province)}` : ""}` : rule.province ? `Only ${regionName(rule.province)}` : rule.country ? `Only ${countryOf(rule.country)}` : sentTo.length ? "All countries" : "All cities",
    rule.paymentMethods.length ? `Only ${rule.paymentMethods.map((method) => paymentLabels[method] ?? method.replaceAll("_", " ")).join(", ")}` : "",
    rule.minOrderAmount ? `Orders from ${money(rule.minOrderAmount)}` : "",
    rule.maxOrderAmount ? `Orders up to ${money(rule.maxOrderAmount)}` : ""
  ].filter(Boolean).join(" · ");
  const amountOf = (rule: TaxRule) => (rule.calculationType === "percentage" ? `${rule.rate}%` : money(rule.fixedAmount));

  const loadRules = async () => {
    try {
      const response = await apiFetch<TaxListResponse>("/api/tax/rules?limit=100&sortBy=name&sortOrder=asc");
      setRules(response.data?.rules ?? []);
      setRegion(response.data?.region ?? null);
      setTotal(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Unable to load your taxes"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
    void apiFetch<{ settings: TaxSettings }>("/api/settings")
      .then((response) => setSettings(response.data?.settings ?? null))
      .catch(() => setError("We could not read whether tax is on. Reload the page to try again."));
    // Without an answer the page is the one of a shop that only sends at home.
    void apiFetch<{ zones: Array<{ countries?: string[] }> }>("/api/shipping/zones?limit=100&isActive=true")
      .then((response) => setSentTo([...new Set((response.data?.zones ?? []).flatMap((zone) => zone.countries ?? []))].sort((one, other) => one.localeCompare(other, "en"))))
      .catch(() => undefined);
  }, []);

  const switchTax = async () => {
    const waiting = rules.filter((rule) => rule.isActive && !idleReason(rule, region));
    const list = waiting.map((rule) => `• ${ruleName(rule)}: ${amountOf(rule)} (${describe(rule)})`).join("\n");
    if (!isTaxOn && waiting.length && !(await ask({ title: "Switch tax on?", text: `Checkout uses these from now on:\n\n${list}\n\nYou can switch it off at any time.`, yes: "Switch on" }))) return;
    setBusyId("switch");
    setError("");
    try {
      const response = await apiFetch<{ settings: TaxSettings }>("/api/settings", { method: "PATCH", body: JSON.stringify({ taxEnabled: !isTaxOn }) });
      setSettings(response.data?.settings ?? null);
      toast.success(isTaxOn ? "Tax is off. Customers pay no tax or extra charges." : "Tax is on. Checkout uses your list now.");
    } catch (switchError) {
      setError(getApiErrorMessage(switchError, "Unable to change this"));
    } finally {
      setBusyId("");
    }
  };

  const startCreate = () => {
    setEditing(null);
    setForm(newForm());
    setFormError("");
  };

  const startEdit = (rule: TaxRule) => {
    setEditing(rule);
    setForm(formFromRule(rule));
    setFormError("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveRule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = formProblem(form, taxName);
    setFormError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const payload = {
        ...payloadFromForm(form),
        // Without a list of states the city is enough to find the place. Only an untouched whole-province rule keeps
        // its province, so it never starts charging every city by itself.
        ...(region ? (isElsewhere ? { province: "" } : {}) : { province: editing?.province && !editing.city && !form.city.trim() ? editing.province : "" })
      };
      if (editing) {
        await apiFetch(`/api/tax/rules/${editing._id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        // The time keeps two rules with one name apart, such as GST in two cities.
        const slug = `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tax"}-${Date.now()}`;
        await apiFetch("/api/tax/rules", { method: "POST", body: JSON.stringify({ ...payload, slug }) });
      }
      toast.success(`${payload.name} saved.${isTaxOn ? "" : " Customers do not pay it yet, because tax is off."}`);
      startCreate();
      await loadRules();
    } catch (saveError) {
      setFormError(getApiErrorMessage(saveError, "Unable to save this"));
    } finally {
      setIsSaving(false);
    }
  };

  const changeRule = async (rule: TaxRule, request: () => Promise<unknown>, done: string) => {
    setBusyId(rule._id);
    setError("");
    try {
      await request();
      if (editing?._id === rule._id) startCreate();
      toast.success(done);
      await loadRules();
    } catch (changeError) {
      setError(getApiErrorMessage(changeError, "Unable to change this"));
    } finally {
      setBusyId("");
    }
  };

  const toggleRule = (rule: TaxRule) =>
    changeRule(
      rule,
      () => apiFetch(`/api/tax/rules/${rule._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !rule.isActive }) }),
      `${ruleName(rule)} is ${rule.isActive ? "off" : "on"}.`
    );

  const deleteRule = async (rule: TaxRule) => {
    if (!(await ask({ title: `Delete "${ruleName(rule)}"?`, text: "New orders no longer pay it. Old orders keep it. You cannot undo this.", yes: "Delete", danger: true }))) return;
    void changeRule(rule, () => apiFetch(`/api/tax/rules/${rule._id}`, { method: "DELETE" }), `${ruleName(rule)} deleted.`);
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <ListPage>
          <PageHead title="Tax and charges">
              Add a tax, or a charge such as {paysAtTheDoorHere() ? "a cash on delivery fee" : "a packing fee"}. Customers see every charge before they order. Ask your accountant which taxes your shop must charge.
            </PageHead>

          <section className={`flex flex-col gap-4 rounded-3xl border p-5 sm:flex-row sm:items-center sm:justify-between ${isTaxOn ? "border-emerald-800 bg-emerald-950/40" : "border-zinc-800 bg-zinc-950"}`}>
            <div>
              <h2 className="text-lg font-semibold text-strong">{settings ? (isTaxOn ? "Tax is on" : "Tax is off") : "Checking..."}</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-300">{isTaxOn ? "Checkout uses the list below." : "Customers pay no tax or extra charges. You can prepare your list first."}</p>
            </div>
            <button type="button" disabled={!settings || busyId === "switch"} onClick={() => void switchTax()} className={`min-h-12 shrink-0 rounded-xl px-6 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${isTaxOn ? "border border-zinc-600 text-strong hover:border-strong" : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"}`}>
              {isTaxOn ? "Switch off" : "Switch on"}
            </button>
          </section>

          {error ? <Problem>{error}</Problem> : null}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-6">
              <section aria-label="Your taxes and charges" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                {isLoading ? <div className="p-4"><Loading /></div> : null}
                {!isLoading && !rules.length && !error ? <p className="px-5 py-14 text-center text-sm leading-6 text-zinc-400">Nothing here yet. Customers pay only for products and delivery.</p> : null}
                <ul className="divide-y divide-zinc-800">
                  {rules.map((rule) => (
                    <li key={rule._id} className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <h2 className="min-w-0 break-words text-lg font-semibold text-strong">{ruleName(rule)}</h2>
                        <p className="shrink-0 text-lg font-semibold text-strong">{amountOf(rule)}</p>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">{describe(rule)}</p>
                      {!rule.isActive ? <p className="mt-2 text-sm font-semibold text-amber-300">Switched off</p> : null}
                      {rule.isActive && idleReason(rule, region) ? <p className="mt-2 text-sm font-semibold leading-6 text-amber-300">{idleReason(rule, region)}</p> : null}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <RowButton onClick={() => startEdit(rule)}>Edit</RowButton>
                        <RowButton disabled={busyId === rule._id} onClick={() => void toggleRule(rule)}>{rule.isActive ? "Switch off" : "Switch on"}</RowButton>
                        <RowButton danger disabled={busyId === rule._id} onClick={() => deleteRule(rule)}>Delete</RowButton>
                      </div>
                    </li>
                  ))}
                </ul>
                {total > rules.length ? <p className="border-t border-zinc-800 px-5 py-4 text-sm text-zinc-400">Showing the first {rules.length} of {total}.</p> : null}
              </section>

              <TaxTester money={money} isTaxOn={isTaxOn} hasCash={hasCash} countries={countries} region={region} city={habitsOf(home).cities[0]} />
            </div>

            <section ref={formRef} aria-label={editing ? `Edit ${ruleName(editing)}` : "Add a tax or charge"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
              <h2 className="text-xl font-semibold text-strong">{editing ? `Edit ${ruleName(editing)}` : "Add a tax or charge"}</h2>
              <form className="mt-5 space-y-5" onSubmit={saveRule} noValidate>
                <Input label="Name" hint="Customers see this name at checkout." value={form.name} onChange={(value) => update("name", value)} placeholder={taxName} />
                <Select label="Type" value={form.kind} onChange={(value) => update("kind", value as TaxForm["kind"])} options={[["percentage", "Percent of the order"], ["fixed", "Fixed amount per order"]]} />
                <Input label={form.kind === "percentage" ? "Percent" : "Amount"} value={form.amount} onChange={(value) => update("amount", value)} numeric placeholder={form.kind === "percentage" ? "5" : "50"} />
                <Select
                  label="How customers pay it"
                  value={form.isIncluded ? "included" : "added"}
                  onChange={(value) => update("isIncluded", value === "included")}
                  options={[["added", "Added to the total"], ["included", "Already in my prices"]]}
                  hint={form.isIncluded ? "The total stays the same. Customers see how much of it is tax." : "The customer pays this on top of your prices."}
                />
                {form.kind === "percentage" ? (
                  <Select label="Charged on" value={form.appliesTo} onChange={(value) => update("appliesTo", value)} options={[["order", "Products, after any discount"], ["shipping", "The delivery fee"], ...(editing && isSpecialTarget(editing.appliesTo) ? [[editing.appliesTo, "Only some products"] as [string, string]] : [])]} />
                ) : null}
                {hasCash || form.payment ? <Select label="Way to pay" value={form.payment} onChange={(value) => update("payment", value)} options={[["", "All"], ["cod", "Only cash on delivery"], ["bank_transfer", "Only bank transfer"], ...(form.payment && !paymentLabels[form.payment] ? [[form.payment, "As set before"] as [string, string]] : [])]} /> : null}
                {sentTo.length || form.country ? (
                  <Select label="Country" value={form.country} onChange={(value) => setForm((current) => ({ ...current, country: value, ...(value && value !== home.toLowerCase() ? { region: "", city: "" } : {}) }))} options={[["", "All countries"], ...[...new Set([...countries.map((country) => country.toLowerCase()), ...(form.country ? [form.country] : [])])].map((kept): [string, string] => [kept, `Only ${countryOf(kept)}`])]} hint={sentTo.length ? "Many shops charge no tax at home on what they send to another country. Ask your accountant." : undefined} />
                ) : null}
                {region && !isElsewhere ? <Select label={region.label} value={region.choices.find(([name]) => name.toLowerCase() === form.region.toLowerCase())?.[0] ?? ""} onChange={(value) => update("region", value)} options={[["", `Every ${regionWord}`], ...region.choices.map(([name, shown]): [string, string] => [name, `Only ${shown}`])]} hint={taxComesOnTop(home) ? `Each ${regionWord} has its own tax. Add one for every ${regionWord} where you must charge it.` : undefined} /> : null}
                {isElsewhere ? null : <Input label="City" hint={sentTo.length ? `Leave empty for all cities. With a city it only counts in ${inSentence(home)}.` : "Leave empty for all cities."} value={form.city} onChange={(value) => update("city", value)} placeholder="All cities" />}
                <Toggle label="Use this one" checked={form.isActive} onChange={(value) => update("isActive", value)} />
                <details className="group rounded-2xl border border-zinc-800">
                  <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">Order size and notes</summary>
                  <div className="space-y-5 border-t border-zinc-800 p-4">
                    <Input label="Only for orders from" hint="Empty means every order." value={form.minOrder} onChange={(value) => update("minOrder", value)} numeric />
                    <Area label="Notes for you" value={form.notes} onChange={(value) => update("notes", value)} />
                  </div>
                </details>
                {formError ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{formError}</p> : null}
                <div className="flex gap-3">
                  <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">
                    {isSaving ? "Saving..." : editing ? "Save changes" : "Add"}
                  </button>
                  {editing ? <button type="button" onClick={startCreate} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button> : null}
                </div>
              </form>
            </section>
          </div>
        </ListPage>
      </AdminLayout>
    </AuthGuard>
  );
}

function TaxTester({ money, isTaxOn, hasCash, countries, region, city: exampleCity }: { money: (value: number) => string; isTaxOn: boolean; hasCash: boolean; countries: string[]; region: TaxRegion | null; city: string }) {
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [amount, setAmount] = useState(String(examplePrice(2500, 40)));
  const [payment, setPayment] = useState("cash_on_delivery");
  const [isChecking, setIsChecking] = useState(false);
  const [quote, setQuote] = useState<TaxQuote | null>(null);
  const [error, setError] = useState("");

  const check = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsChecking(true);
    setError("");
    try {
      const response = await apiFetch<{ quote: TaxQuote }>("/api/tax/preview", { method: "POST", body: JSON.stringify({ country: country || undefined, region: state || undefined, city: city.trim() || undefined, subtotal: Number(amount) || 0, paymentMethod: hasCash ? payment : "bank_transfer" }) });
      setQuote(response.data?.quote ?? null);
    } catch (checkError) {
      setQuote(null);
      setError(getApiErrorMessage(checkError, "Unable to check this order."));
    } finally {
      setIsChecking(false);
    }
  };

  const rows: Array<[string, string]> = quote ? [
    ["Products", money(quote.subtotal)],
    ["Delivery", quote.deliveryFee ? money(quote.deliveryFee) : "Free"],
    ...quote.lines.filter((line) => !line.included).map((line): [string, string] => [line.label, money(line.amount)]),
    ...(quote.waiting ?? []).map((label): [string, string] => [label, "Choose the state"]),
    ["Total", money(quote.total)],
    ...quote.lines.filter((line) => line.included).map((line): [string, string] => [`Includes ${line.label}`, money(line.amount)])
  ] : [];

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
      <h2 className="text-lg font-semibold text-strong">Check what a customer pays</h2>
      {!isTaxOn ? <p className="mt-1 text-sm leading-6 text-zinc-400">This shows the total after you switch tax on.</p> : null}
      <form onSubmit={check} className="mt-4 grid items-end gap-3 sm:grid-cols-2">
        {countries.length > 1 ? <Select label="Country" value={country || countries[0]!} onChange={(value) => { setCountry(value); setQuote(null); }} options={countries.map((name): [string, string] => [name, name])} /> : null}
        {region && (!country || country === countries[0]) ? <Select label={region.label} value={state} onChange={(value) => { setState(value); setQuote(null); }} options={[["", "Please choose"], ...region.choices]} /> : null}
        <Input label="City" value={city} onChange={setCity} placeholder={exampleCity} />
        <Input label="Order amount" value={amount} onChange={setAmount} numeric />
        {hasCash ? <Select label="Way to pay" value={payment} onChange={setPayment} options={[["cash_on_delivery", "Cash on delivery"], ["bank_transfer", "Bank transfer"]]} /> : null}
        <button type="submit" disabled={isChecking} className="min-h-12 rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-strong transition hover:border-strong disabled:opacity-50">{isChecking ? "Checking..." : "Check"}</button>
      </form>
      {error ? <p role="alert" className="mt-4 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}
      {quote ? (
        <dl role="status" className="mt-5 space-y-2 border-t border-zinc-800 pt-4 text-base">
          {rows.map(([label, value]) => (
            <div key={label} className={`flex justify-between gap-4 ${label === "Total" ? "font-semibold text-strong" : "text-zinc-300"}`}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
