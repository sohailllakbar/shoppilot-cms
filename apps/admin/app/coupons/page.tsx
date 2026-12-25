"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { Area, DateInput, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch } from "../lib/api";
import { toStoreDay } from "../lib/storeDay";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import type { Coupon, CouponDiscountType, CouponListResponse, CouponValidationResponse } from "./types";

const emptyForm = {
  code: "",
  title: "",
  description: "",
  discountType: "percentage" as CouponDiscountType,
  discountValue: "",
  minimumOrderAmount: "",
  maximumDiscountAmount: "",
  usageLimit: "",
  startDate: "",
  endDate: "",
  isActive: true
};

type CouponForm = typeof emptyForm;

const blankIfZero = (value: number | null) => (value ? String(value) : "");

const formFromCoupon = (coupon: Coupon, timeZone?: string): CouponForm => ({
  code: coupon.code,
  // Left empty, the name is the code itself.
  title: coupon.title === coupon.code ? "" : coupon.title,
  description: coupon.description,
  discountType: coupon.discountType,
  discountValue: String(coupon.discountValue),
  minimumOrderAmount: blankIfZero(coupon.minimumOrderAmount),
  maximumDiscountAmount: blankIfZero(coupon.maximumDiscountAmount),
  usageLimit: blankIfZero(coupon.usageLimit),
  startDate: toStoreDay(coupon.startDate, timeZone),
  endDate: toStoreDay(coupon.endDate, timeZone),
  isActive: coupon.isActive
});

const payloadFromForm = (form: CouponForm) => ({
  code: form.code.trim(),
  title: form.title.trim() || form.code.trim(),
  description: form.description.trim(),
  discountType: form.discountType,
  discountValue: Number(form.discountValue),
  minimumOrderAmount: Number(form.minimumOrderAmount),
  maximumDiscountAmount: form.discountType === "percentage" ? Number(form.maximumDiscountAmount) || null : null,
  usageLimit: Number(form.usageLimit) || null,
  startDate: form.startDate || null,
  endDate: form.endDate || null,
  isActive: form.isActive
});

const formProblem = (form: CouponForm) => {
  const payload = payloadFromForm(form);
  if (!payload.code) return "Write a code, for example EID10.";
  if (!(payload.discountValue > 0)) return "Write how much customers save.";
  if (payload.discountType === "percentage" && payload.discountValue > 100) return "A discount cannot be more than 100 percent.";
  if (!Number.isFinite(payload.minimumOrderAmount) || !Number.isFinite(Number(form.maximumDiscountAmount))) return "Amounts must be numbers.";
  if (!Number.isInteger(Number(form.usageLimit))) return "The number of uses must be a whole number.";
  if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) return "The last day must be after the first day.";
  return "";
};

/** Why shoppers cannot use this coupon now, or nothing when they can. */
const whyNot = (coupon: Coupon, day: (value: string) => string) => {
  if (!coupon.isActive) return "Switched off";
  if (coupon.startDate && new Date(coupon.startDate).getTime() > Date.now()) return `Starts on ${day(coupon.startDate)}`;
  if (coupon.endDate && new Date(coupon.endDate).getTime() < Date.now()) return `Ended on ${day(coupon.endDate)}`;
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return "Used up";
  return "";
};

export default function CouponsPage() {
  const { formatMoney, symbol } = useMoney();
  const timeZone = useStoreSettings()?.timezone;
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<CouponListResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [limit, setLimit] = useState(20);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const day = (value: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(`${toStoreDay(value, timeZone)}T12:00:00`));
  const update = <Field extends keyof CouponForm>(field: Field, value: CouponForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: String(limit) });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("isActive", status);
    return params.toString();
  }, [limit, search, status]);

  const loadCoupons = async (isCurrent = () => true) => {
    try {
      const { data } = await apiFetch<CouponListResponse>(`/api/coupons?${query}`);
      if (!isCurrent()) return;
      setCoupons(data?.coupons ?? []);
      setTotal(data?.pagination.total ?? 0);
      setSummary(data?.summary ?? null);
      setError("");
    } catch (loadError) {
      if (isCurrent()) setError(loadError instanceof Error ? loadError.message : "Unable to load your coupons");
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  };

  useEffect(() => {
    let isLatest = true;
    // Waits until the owner stops typing, and never lets an older answer replace a newer one.
    const timer = window.setTimeout(() => void loadCoupons(() => isLatest), search ? 250 : 0);
    return () => {
      isLatest = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const showForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
  };

  const startEdit = (coupon: Coupon) => {
    setEditing(coupon);
    setForm(formFromCoupon(coupon, timeZone));
    setFormError("");
    setMessage("");
    showForm();
  };

  const saveCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const problem = formProblem(form);
    setFormError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const payload = payloadFromForm(form);
      await apiFetch(editing ? `/api/coupons/${editing._id}` : "/api/coupons", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setMessage(`${payload.code} saved.${payload.isActive ? "" : " It is switched off, so nobody can use it yet."}`);
      startCreate();
      await loadCoupons();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Unable to save this coupon");
    } finally {
      setIsSaving(false);
    }
  };

  const changeCoupon = async (coupon: Coupon, request: () => Promise<unknown>, done: string) => {
    setBusyId(coupon._id);
    setMessage("");
    setError("");
    try {
      await request();
      if (editing?._id === coupon._id) startCreate();
      setMessage(done);
      await loadCoupons();
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : "Unable to change this coupon");
    } finally {
      setBusyId("");
    }
  };

  const toggleCoupon = (coupon: Coupon) =>
    changeCoupon(
      coupon,
      () => apiFetch(`/api/coupons/${coupon._id}`, { method: "PATCH", body: JSON.stringify({ isActive: !coupon.isActive }) }),
      `${coupon.code} is ${coupon.isActive ? "off. Nobody can use it now." : "on."}`
    );

  const deleteCoupon = async (coupon: Coupon) => {
    if (!(await ask({ title: `Delete the coupon ${coupon.code}?`, text: "Shoppers can no longer use it, and you cannot undo this. Orders that already used it keep their discount.", yes: "Delete", danger: true }))) return;
    void changeCoupon(coupon, () => apiFetch(`/api/coupons/${coupon._id}`, { method: "DELETE" }), `${coupon.code} deleted.`);
  };

  const isFiltered = Boolean(search.trim() || status);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Coupons</h1>
              <p className="mt-3 max-w-3xl text-base leading-7 text-zinc-400">
                Codes shoppers write at checkout to pay less.
                {summary?.total ? ` ${summary.active} of ${summary.total} work now, used ${summary.totalUsage} ${summary.totalUsage === 1 ? "time" : "times"} so far.` : ""}
              </p>
            </div>
            <button type="button" onClick={() => { startCreate(); showForm(); }} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:w-auto lg:hidden">Add a coupon</button>
          </header>

          {message ? <p role="status" className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-400">{message}</p> : null}
          {error ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-6">
              <section aria-label="Your coupons" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                {isFiltered || (summary?.total ?? 0) > 5 ? (
                  <div className="grid gap-3 border-b border-zinc-800 p-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                    <Input label="Search" value={search} onChange={setSearch} placeholder="Code or name" />
                    <Select label="Show" value={status} onChange={setStatus} options={[["", "All"], ["true", "Switched on"], ["false", "Switched off"]]} />
                  </div>
                ) : null}
                {isLoading ? <p className="px-5 py-14 text-center text-sm text-zinc-400">Loading your coupons...</p> : null}
                {!isLoading && !coupons.length && !error ? (
                  <p className="px-5 py-14 text-center text-sm leading-6 text-zinc-400">{isFiltered ? "No coupon fits this search." : "No coupons yet. Add your first one, for example 10% off for new customers."}</p>
                ) : null}
                <ul className="divide-y divide-zinc-800">
                  {coupons.map((coupon) => {
                    const problem = whyNot(coupon, day);
                    return (
                      <li key={coupon._id} className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h2 className="break-words font-admin-mono text-lg font-semibold tracking-wide text-white">{coupon.code}</h2>
                            {coupon.title !== coupon.code ? <p className="mt-1 break-words text-sm leading-6 text-zinc-400">{coupon.title}</p> : null}
                          </div>
                          <p className="shrink-0 text-lg font-semibold text-white">{coupon.discountType === "percentage" ? `${coupon.discountValue}% off` : `${formatMoney(coupon.discountValue)} off`}</p>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-zinc-400">
                          {[
                            coupon.minimumOrderAmount ? `Orders from ${formatMoney(coupon.minimumOrderAmount)}` : "All orders",
                            coupon.maximumDiscountAmount && coupon.discountType === "percentage" ? `At most ${formatMoney(coupon.maximumDiscountAmount)} off` : "",
                            `Used ${coupon.usedCount}${coupon.usageLimit ? ` of ${coupon.usageLimit}` : ""} ${(coupon.usageLimit ?? coupon.usedCount) === 1 ? "time" : "times"}`,
                            coupon.endDate && !problem ? `Until ${day(coupon.endDate)}` : ""
                          ].filter(Boolean).join(" · ")}
                        </p>
                        <p className={`mt-2 text-sm font-semibold ${problem ? "text-amber-300" : "text-emerald-400"}`}>{problem || "Works now"}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <RowButton onClick={() => startEdit(coupon)}>Edit</RowButton>
                          <RowButton disabled={busyId === coupon._id} onClick={() => void toggleCoupon(coupon)}>{coupon.isActive ? "Switch off" : "Switch on"}</RowButton>
                          <RowButton danger disabled={busyId === coupon._id} onClick={() => void deleteCoupon(coupon)}>Delete</RowButton>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {total > coupons.length ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 px-5 py-4 text-sm text-zinc-400">
                    <span>Showing {coupons.length} of {total}</span>
                    {limit < 100 ? <RowButton onClick={() => setLimit(100)}>Show more</RowButton> : <span>Use the search to find the others.</span>}
                  </div>
                ) : null}
              </section>

              <CouponTester formatMoney={formatMoney} />
            </div>

            <section ref={formRef} aria-label={editing ? `Edit ${editing.code}` : "Add a coupon"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
              <h2 className="break-words text-xl font-semibold text-white">{editing ? `Edit ${editing.code}` : "Add a coupon"}</h2>
              <form className="mt-5 space-y-5" onSubmit={saveCoupon} noValidate>
                <Input label="Code" hint="What shoppers write. Short and easy to remember." value={form.code} onChange={(value) => update("code", value.toUpperCase().replace(/\s/g, ""))} placeholder="EID10" />
                <Select label="Kind of discount" value={form.discountType} onChange={(value) => update("discountType", value as CouponDiscountType)} options={[["percentage", "A part of the price (%)"], ["fixed", `A fixed amount (${symbol})`]]} />
                <Input label={form.discountType === "percentage" ? "Percent off" : `Amount off (${symbol})`} value={form.discountValue} onChange={(value) => update("discountValue", value)} numeric placeholder={form.discountType === "percentage" ? "10" : "500"} />
                {form.discountType === "percentage" ? <Input label={`Largest discount (${symbol})`} hint="Protects you on very big orders. Empty means no limit." value={form.maximumDiscountAmount} onChange={(value) => update("maximumDiscountAmount", value)} numeric /> : null}
                <Input label={`Smallest order (${symbol})`} hint="Empty means every order." value={form.minimumOrderAmount} onChange={(value) => update("minimumOrderAmount", value)} numeric />
                <div className="grid grid-cols-2 gap-3">
                  <DateInput label="First day" value={form.startDate} onChange={(value) => update("startDate", value)} />
                  <DateInput label="Last day" min={form.startDate} value={form.endDate} onChange={(value) => update("endDate", value)} />
                </div>
                <p className="!mt-1.5 text-sm leading-6 text-zinc-400">It works until midnight of the last day. Leave both empty for no end.</p>
                <Toggle label="Shoppers can use it" checked={form.isActive} onChange={(value) => update("isActive", value)} />
                <details className="group rounded-2xl border border-zinc-800">
                  <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">Number of uses, name and notes</summary>
                  <div className="space-y-5 border-t border-zinc-800 p-4">
                    <Input label="How many times in total" hint="By all shoppers together. Empty means no limit." value={form.usageLimit} onChange={(value) => update("usageLimit", value)} numeric />
                    <Input label="Name" hint="Only you see it." value={form.title} onChange={(value) => update("title", value)} placeholder="Eid sale 2027" />
                    <Area label="Notes for you" value={form.description} onChange={(value) => update("description", value)} />
                  </div>
                </details>
                {formError ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{formError}</p> : null}
                <div className="flex gap-3">
                  <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">
                    {isSaving ? "Saving..." : editing ? "Save changes" : "Add coupon"}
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

function CouponTester({ formatMoney }: { formatMoney: (value: number) => string }) {
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("2500");
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState("");

  const check = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code.trim()) return setResult("Write a code first.");
    if (!(Number(amount) > 0)) return setResult("Write an order amount first.");
    setIsChecking(true);
    try {
      const { data } = await apiFetch<CouponValidationResponse>("/api/coupons/validate", { method: "POST", body: JSON.stringify({ code: code.trim(), orderAmount: Number(amount) }) });
      if (data) setResult(`The customer saves ${formatMoney(data.discountAmount)} and pays ${formatMoney(data.finalAmount)}, plus delivery.`);
    } catch (checkError) {
      setResult(checkError instanceof Error ? checkError.message : "Unable to check this code.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
      <h2 className="text-lg font-semibold text-white">Check what a customer saves</h2>
      <form onSubmit={check} className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
        <Input label="Code" value={code} onChange={(value) => setCode(value.toUpperCase())} placeholder="EID10" />
        <Input label="Order amount" value={amount} onChange={setAmount} numeric />
        <button type="submit" disabled={isChecking} className="min-h-12 rounded-xl border border-zinc-600 bg-zinc-900 px-6 text-sm font-semibold text-white transition hover:border-white disabled:opacity-50">{isChecking ? "Checking..." : "Check"}</button>
      </form>
      {result ? <p role="status" className="mt-4 text-base leading-7 text-zinc-200">{result}</p> : null}
    </section>
  );
}
