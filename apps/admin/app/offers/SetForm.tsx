import { setSaving } from "@shoppilot/shared";
import { useState, type FormEvent } from "react";
import { ChosenProducts } from "../components/ChosenProducts";
import type { PickedProduct } from "../components/ProductPicker";
import { DateInput, Input } from "../components/simpleForm";
import { toStoreDay } from "../lib/storeDay";
import type { Offer } from "./types";

type SetFormData = { name: string; products: PickedProduct[]; way: "percent" | "price"; percent: string; price: string; startDate: string; endDate: string };

export type SetPayload = { name: string; products: string[]; percent: number | null; price: number | null; startDate: string | null; endDate: string | null };

const maxInSet = 6;
const quickPercents = ["5", "10", "15", "20"];
const emptyForm: SetFormData = { name: "", products: [], way: "percent", percent: "10", price: "", startDate: "", endDate: "" };

const formOf = (offer: Offer, timeZone?: string): SetFormData => ({
  name: offer.name,
  products: offer.products,
  way: offer.price ? "price" : "percent",
  percent: String(offer.percent ?? 10),
  price: offer.price ? String(offer.price) : "",
  // An old set runs again with new days.
  startDate: offer.status === "ended" ? "" : toStoreDay(offer.startDate, timeZone),
  endDate: offer.status === "ended" ? "" : toStoreDay(offer.endDate, timeZone)
});

const termsOf = ({ way, percent, price }: SetFormData) => (way === "percent" ? { percent: Number(percent), price: null } : { percent: null, price: Number(price.replace(/,/g, "")) });

const problemOf = (form: SetFormData, apart: number) => {
  if (!form.name.trim()) return "Give this set a name. Shoppers see it.";
  if (form.products.length < 2) return "Choose at least 2 products.";
  const { percent, price } = termsOf(form);
  if (percent !== null && (!Number.isInteger(percent) || percent < 1 || percent > 90)) return "Write how many percent, from 1 to 90.";
  if (price !== null && !(price > 0)) return "Write the price of the whole set.";
  if (price !== null && price >= apart) return "One by one, these products do not cost more than this. Write a lower price.";
  if (form.startDate && form.endDate && form.endDate < form.startDate) return "The last day must be after the first day.";
  return "";
};

type SetFormProps = { offer: Offer | null; today: string; timeZone?: string; isSaving: boolean; error: string; formatMoney: (value: number) => string; onSave: (payload: SetPayload) => void; onCancel: () => void };

export function SetForm({ offer, today, timeZone, isSaving, error, formatMoney, onSave, onCancel }: SetFormProps) {
  const [form, setForm] = useState(() => (offer ? formOf(offer, timeZone) : emptyForm));
  const [problem, setProblem] = useState("");
  const update = (patch: Partial<SetFormData>) => {
    setProblem("");
    setForm((current) => ({ ...current, ...patch }));
  };

  const prices = form.products.map(({ lowest = 0 }) => ({ price: lowest, lowest }));
  const apart = prices.reduce((sum, { price }) => sum + price, 0);
  const saving = form.products.length > 1 ? setSaving(termsOf(form), prices) : 0;
  const isReady = saving > 0 && saving < apart;

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const wrong = problemOf(form, apart);
    setProblem(wrong);
    if (wrong) return;
    onSave({ name: form.name.trim(), products: form.products.map(({ _id }) => _id), ...termsOf(form), startDate: form.startDate || null, endDate: form.endDate || null });
  };

  return (
    <form className="mt-5 space-y-5" onSubmit={save} noValidate>
      <Input label="Name of the set" hint="Shoppers see it, also on their order." value={form.name} onChange={(name) => update({ name: name.slice(0, 60) })} placeholder="The festive look" />
      <div>
        <p className="mb-2 text-sm font-semibold text-zinc-300">Which products?</p>
        <ChosenProducts label="Choose products" max={maxInSet} isOrdered value={form.products} onChange={(products) => update({ products })} />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-zinc-300">What do they cost together?</legend>
        <div className="grid grid-cols-2 gap-2">
          {([["percent", "Percent off"], ["price", "Own price"]] as const).map(([way, name]) => (
            <label key={way} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm font-semibold text-strong transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${form.way === way ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`}>
              <input type="radio" name="way" checked={form.way === way} onChange={() => update({ way })} className="h-4 w-4 accent-emerald-500" />
              {name}
            </label>
          ))}
        </div>
        <div className="mt-3">
          {form.way === "percent" ? (
            <>
              <Input label="Percent off" value={form.percent} onChange={(percent) => update({ percent })} numeric />
              <div className="mt-2 grid grid-cols-4 gap-2">
                {quickPercents.map((percent) => (
                  <button key={percent} type="button" aria-pressed={form.percent === percent} onClick={() => update({ percent })} className={`min-h-11 rounded-xl border text-sm font-semibold transition ${form.percent === percent ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>{percent}%</button>
                ))}
              </div>
            </>
          ) : (
            <Input label="Price of the whole set" hint="For the cheapest sizes. A dearer size adds its difference." value={form.price} onChange={(price) => update({ price })} numeric />
          )}
        </div>
      </fieldset>
      {form.products.length > 1 ? (
        <dl role="status" className="space-y-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm leading-6 text-zinc-400">
          <div className="flex justify-between gap-3"><dt>One by one</dt><dd className="text-zinc-200">{formatMoney(apart)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Together</dt><dd className="font-semibold text-strong">{isReady ? formatMoney(apart - saving) : "–"}</dd></div>
          <div className="flex justify-between gap-3"><dt>A shopper saves</dt><dd className="font-semibold text-emerald-300">{isReady ? formatMoney(saving) : "–"}</dd></div>
        </dl>
      ) : null}
      <details open={Boolean(form.startDate || form.endDate) || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-emerald-400">Only for some days</summary>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <DateInput label="First day" value={form.startDate} onChange={(startDate) => update({ startDate })} />
          <DateInput label="Last day" min={form.startDate || today} value={form.endDate} onChange={(endDate) => update({ endDate })} />
        </div>
      </details>
      {problem || error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{problem || error}</p> : null}
      <div className="flex gap-3">
        <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">{isSaving ? "Saving..." : offer && offer.status !== "ended" ? "Save changes" : "Put it in the store"}</button>
        {offer ? <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button> : null}
      </div>
    </form>
  );
}
