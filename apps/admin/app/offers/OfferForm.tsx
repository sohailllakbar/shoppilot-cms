import { say } from "@shoppilot/shared";
import { BadgePercent, Gift, Layers, Sparkles, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ChosenProducts } from "../components/ChosenProducts";
import { DateInput, Input, Select } from "../components/simpleForm";
import { useData } from "../lib/useData";
import { emptyForm, formOf, maxInSet, numberOf, payloadOf, problemOf, setPrices, usualName, type OfferFormData } from "./offerData";
import type { Offer, OfferKind, OfferPayload, OfferScope } from "./types";

export const kinds: Array<{ kind: OfferKind; name: string; text: string; icon: LucideIcon }> = [
  { kind: "set", name: "A set", text: "Products that cost less together", icon: Layers },
  { kind: "more", name: "Buy more", text: "Buy 2, get 1 free", icon: BadgePercent },
  { kind: "gift", name: "A free gift", text: "For orders from an amount", icon: Gift },
  { kind: "first", name: "First order", text: "A lower price for new customers", icon: Sparkles }
];

type Fields = { form: OfferFormData; update: (patch: Partial<OfferFormData>) => void; formatMoney: (value: number) => string };
const choice = (isChosen: boolean) => `cursor-pointer rounded-xl border transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${isChosen ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`;
const label = "mb-2 text-sm font-semibold text-zinc-300";

/** Percent off, or an amount of money. */
function Price({ form, update, question, money }: Pick<Fields, "form" | "update"> & { question: string; money: { choice: string; label: string; hint?: string } }) {
  return (
    <fieldset>
      <legend className={label}>{question}</legend>
      <div className="grid grid-cols-2 gap-2">
        {([["percent", "Percent off"], ["money", money.choice]] as const).map(([way, name]) => (
          <label key={way} className={`flex min-h-12 items-center gap-3 px-4 text-sm font-semibold text-strong ${choice(form.way === way)}`}>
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
              {["5", "10", "15", "20"].map((percent) => (
                <button key={percent} type="button" aria-pressed={form.percent === percent} onClick={() => update({ percent })} className={`min-h-11 rounded-xl border text-sm font-semibold transition ${form.percent === percent ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>{percent}%</button>
              ))}
            </div>
          </>
        ) : (
          <Input label={money.label} hint={money.hint} value={form.money} onChange={(value) => update({ money: value })} numeric />
        )}
      </div>
    </fieldset>
  );
}

function SetFields({ form, update, formatMoney }: Fields) {
  const { apart, saving } = setPrices(form);
  return (
    <>
      <div>
        <p className={label}>Which products?</p>
        <ChosenProducts label="Choose products" max={maxInSet} isOrdered value={form.products} onChange={(products) => update({ products })} />
      </div>
      <Price form={form} update={update} question="What do they cost together?" money={{ choice: "Own price", label: "Price of the whole set", hint: "For the cheapest sizes. A dearer size adds its difference." }} />
      {form.products.length > 1 ? (
        <dl role="status" className="space-y-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm leading-6 text-zinc-400">
          <div className="flex justify-between gap-3"><dt>One by one</dt><dd className="text-zinc-200">{formatMoney(apart)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Together</dt><dd className="font-semibold text-strong">{saving ? formatMoney(apart - saving) : "–"}</dd></div>
          <div className="flex justify-between gap-3"><dt>A shopper saves</dt><dd className="font-semibold text-emerald-300">{saving ? formatMoney(saving) : "–"}</dd></div>
        </dl>
      ) : null}
    </>
  );
}

const lessChoices: Array<[string, string]> = [["100", "Nothing, they are free"], ["50", "Half the price"], ["25", "25% less"]];

function MoreFields({ form, update }: Fields) {
  const categories = useData<{ items: Array<{ _id: string; name: string }> }>(form.scope === "category" ? "/api/categories?page=1&limit=100" : null).data?.items ?? [];
  const [buy, free] = [numberOf(form.buy) || 0, numberOf(form.free) || 0];
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Input label="They buy" value={form.buy} onChange={(value) => update({ buy: value })} numeric />
        <Input label="They get" value={form.free} onChange={(value) => update({ free: value })} numeric />
      </div>
      <Select label="What do the extra ones cost?" value={form.percent} onChange={(percent) => update({ percent })} options={lessChoices.some(([value]) => value === form.percent) ? lessChoices : [...lessChoices, [form.percent, `${form.percent}% less`]]} />
      <Select label="On what?" value={form.scope} onChange={(scope) => update({ scope: scope as OfferScope })} options={[["all", "Everything in the store"], ["category", "One category"], ["products", "Products I choose"]]} />
      {form.scope === "category" ? <Select label="Category" value={form.category} onChange={(category) => update({ category })} options={[["", "Choose one"], ...categories.map(({ _id, name }): [string, string] => [_id, name])]} /> : null}
      {form.scope === "products" ? <ChosenProducts label="Choose products" value={form.products} onChange={(products) => update({ products })} /> : null}
      {buy && free ? <p role="status" className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm leading-6 text-zinc-300">Of every {buy + free} products in the bag, the {free === 1 ? "cheapest one" : `${free} cheapest`} {free === 1 ? "is" : "are"} {form.percent === "100" ? "free" : `${form.percent}% cheaper`}.</p> : null}
    </>
  );
}

function GiftFields({ form, update }: Fields) {
  return (
    <>
      <div>
        <p className={label}>What is the gift?</p>
        <ChosenProducts label="Choose the gift" max={1} value={form.products} onChange={(products) => update({ products })} />
        <p className="mt-2 text-sm leading-6 text-zinc-400">{say("Something without sizes or colours. It goes into the bag by itself and leaves your stock. When none is left, the offer rests.")}</p>
      </div>
      <Input label="For orders from" hint="Counted after other offers, before delivery." value={form.money} onChange={(money) => update({ money })} numeric />
    </>
  );
}

function FirstFields({ form, update }: Fields) {
  return (
    <>
      <Price form={form} update={update} question="How much less?" money={{ choice: "Amount", label: "How much comes off" }} />
      <p className="text-sm leading-6 text-zinc-400">{say("We look at the email and the phone at the checkout. Somebody who ordered before pays the normal price. A cancelled order does not count.")}</p>
    </>
  );
}

const fieldsOf: Record<OfferKind, (props: Fields) => React.JSX.Element> = { set: SetFields, more: MoreFields, gift: GiftFields, first: FirstFields };

type OfferFormProps = { offer: Offer | null; today: string; timeZone?: string; isSaving: boolean; error: string; formatMoney: (value: number) => string; onSave: (payload: OfferPayload) => void; onCancel: () => void };

export function OfferForm({ offer, today, timeZone, isSaving, error, formatMoney, onSave, onCancel }: OfferFormProps) {
  const [form, setForm] = useState(() => (offer ? formOf(offer, timeZone) : emptyForm("set")));
  const [problem, setProblem] = useState("");
  const update = (patch: Partial<OfferFormData>) => {
    setProblem("");
    setForm((current) => ({ ...current, ...patch }));
  };
  const Fields = fieldsOf[form.kind];
  const usual = usualName(form, formatMoney);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const wrong = problemOf(form);
    setProblem(wrong);
    if (!wrong) onSave(payloadOf(form, form.name.trim() || usual));
  };

  return (
    <form className="mt-5 space-y-5" onSubmit={save} noValidate>
      {offer ? null : (
        <fieldset>
          <legend className={label}>What kind of offer?</legend>
          <div className="grid grid-cols-2 gap-2">
            {kinds.map(({ kind, name, text, icon: Icon }) => (
              <label key={kind} className={`block p-3 ${choice(form.kind === kind)}`}>
                <input type="radio" name="kind" checked={form.kind === kind} onChange={() => { setProblem(""); setForm({ ...emptyForm(kind), startDate: form.startDate, endDate: form.endDate }); }} className="sr-only" />
                <Icon aria-hidden="true" className={`h-5 w-5 ${form.kind === kind ? "text-emerald-300" : "text-zinc-400"}`} />
                <span className="mt-2 block text-sm font-semibold text-strong">{name}</span>
                <span className="mt-0.5 block text-sm leading-5 text-zinc-400">{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {form.kind === "set" ? <Input label="Name of the set" hint="Shoppers see it, also on their order." value={form.name} onChange={(name) => update({ name: name.slice(0, 60) })} placeholder="The festive look" /> : null}
      <Fields form={form} update={update} formatMoney={formatMoney} />
      {form.kind === "set" ? null : <Input label="Your words for it (optional)" hint="Shoppers see them on the product page and in the bag." value={form.name} onChange={(name) => update({ name: name.slice(0, 60) })} placeholder={usual} />}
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
