import { useState, type FormEvent } from "react";
import { Area, DateInput, Input, Select, Toggle } from "../components/simpleForm";
import type { GiftCardKind } from "./types";

type NewKind = Exclude<GiftCardKind, "return">;
export type NewCardPayload = { amount: number; kind: NewKind; paidBy?: string; name: string; phone: string; email: string; message: string; validUntil: string | null; sendEmail: boolean };

const kinds: Array<[kind: NewKind, name: string, text: string]> = [["sold", "Sold", "Somebody pays you for it"], ["present", "A present", "You give it away"]];
/** Round sums that somebody would give, in the money of the shop. */
const usual = [25, 50, 100, 200];
const amountsIn: Record<string, number[]> = {
  ...Object.fromEntries(["PKR", "INR", "BDT", "TRY"].map((currency) => [currency, [1000, 2000, 5000, 10000]])),
  ...Object.fromEntries(["AED", "SAR", "QAR", "MYR", "ZAR"].map((currency) => [currency, [100, 200, 500, 1000]])),
  NGN: [5000, 10000, 20000, 50000]
};
const choice = (isChosen: boolean) => `block cursor-pointer rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${isChosen ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`;

type NewCardProps = { today: string; currency?: string; symbol: string; formatMoney: (value: number) => string; isSaving: boolean; error: string; onSave: (payload: NewCardPayload) => void };

export function NewCard({ today, currency = "", symbol, formatMoney, isSaving, error, onSave }: NewCardProps) {
  const [form, setForm] = useState({ amount: "", kind: "sold" as NewKind, paidBy: "cash", name: "", phone: "", email: "", message: "", validUntil: "", sendEmail: true });
  const [problem, setProblem] = useState("");
  const update = (patch: Partial<typeof form>) => {
    setProblem("");
    setForm((current) => ({ ...current, ...patch }));
  };
  const email = form.email.trim();

  const save = (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) return setProblem("Write how much is on the card.");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setProblem("Please check the email address.");
    onSave({
      amount,
      kind: form.kind,
      ...(form.kind === "sold" && form.paidBy !== "later" ? { paidBy: form.paidBy } : {}),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email,
      message: form.message.trim(),
      validUntil: form.validUntil || null,
      sendEmail: Boolean(email) && form.sendEmail
    });
  };

  return (
    <form className="mt-5 space-y-5" onSubmit={save} noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-zinc-300">What is it?</legend>
        <div className="grid grid-cols-2 gap-2">
          {kinds.map(([kind, name, text]) => (
            <label key={kind} className={choice(form.kind === kind)}>
              <input type="radio" name="kind" checked={form.kind === kind} onChange={() => update({ kind })} className="sr-only" />
              <span className="block text-sm font-semibold text-strong">{name}</span>
              <span className="mt-0.5 block text-sm leading-5 text-zinc-400">{text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Input label={`How much is on it? (${symbol})`} value={form.amount} onChange={(amount) => update({ amount })} numeric />
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(amountsIn[currency] ?? usual).map((amount) => <button key={amount} type="button" aria-pressed={form.amount === String(amount)} onClick={() => update({ amount: String(amount) })} className={`min-h-11 rounded-xl border px-2 text-sm font-semibold transition ${form.amount === String(amount) ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 text-zinc-300 hover:border-zinc-500"}`}>{formatMoney(amount)}</button>)}
        </div>
      </div>
      {form.kind === "sold" ? <Select label="How was it paid?" hint={form.paidBy === "later" ? "Nothing is written down. You can do it later under Payments." : "It is written down under Payments for you."} value={form.paidBy} onChange={(paidBy) => update({ paidBy })} options={[["cash", "Cash"], ["bank_transfer", "Bank transfer"], ["card", "Card"], ["later", "Not paid yet"]]} /> : null}
      <Input label="Who gets it?" hint="You can leave this empty." value={form.name} onChange={(name) => update({ name: name.slice(0, 120) })} autoComplete="off" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <Input label="Their WhatsApp" type="tel" value={form.phone} onChange={(phone) => update({ phone: phone.slice(0, 40) })} autoComplete="off" />
        <Input label="Their email" type="email" value={form.email} onChange={(value) => update({ email: value })} autoComplete="off" />
      </div>
      {email ? <Toggle label="Send it by email now" checked={form.sendEmail} onChange={(sendEmail) => update({ sendEmail })} /> : null}
      <Area label="A few words for them" rows={2} placeholder="Happy birthday! Buy something you love." value={form.message} onChange={(message) => update({ message: message.slice(0, 300) })} />
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-emerald-400">It ends on a day</summary>
        <div className="pt-2"><DateInput label="Last day" min={today} value={form.validUntil} onChange={(validUntil) => update({ validUntil })} /></div>
      </details>
      {problem || error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{problem || error}</p> : null}
      <button type="submit" disabled={isSaving} className="min-h-12 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">{isSaving ? "Making it…" : "Make the card"}</button>
    </form>
  );
}
