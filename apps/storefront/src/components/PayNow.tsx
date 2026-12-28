import type { PayToAccount, SaysPaid } from "@shoppilot/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { copyText } from "../lib/copyText";
import { formatMoney, requestStorefrontApi, useStoreStatus } from "../lib/storefront";
import { Notice, SelectField, TextField } from "./TextField";

type PayNowProps = {
  orderNumber: string;
  phone: string;
  /** What to send now. */
  amount: number;
  /** What the courier collects afterwards, when only a part is asked for. */
  rest?: number;
  saysPaid?: SaysPaid | null;
  onSaid: (saysPaid: SaysPaid) => void;
};

/** Where to send the money, and a place to say that it is sent, so nobody has to write to the shop and wait. */
export function PayNow({ orderNumber, phone, amount, rest = 0, saysPaid, onSaid }: PayNowProps) {
  const { settings } = useStoreStatus();
  const accounts = settings.payTo ?? [];
  const words = (accounts.length ? settings.payNote : settings.bankTransferDetails)?.trim();
  const [isOpen, setIsOpen] = useState(false);

  if (saysPaid?.state === "waiting" && !isOpen) {
    return (
      <section aria-label="Your payment" className="space-y-1">
        <Notice tone="good">
          <p className="font-medium">Thank you. We look for your money now.</p>
          <p>You sent {formatMoney(saysPaid.amount)}{saysPaid.payTo ? ` to ${saysPaid.payTo}` : ""}, number {saysPaid.reference}. When it is here, you see it on the page of your order.</p>
        </Notice>
        <button type="button" onClick={() => setIsOpen(true)} className="link-quiet min-h-11 text-sm underline">Something is wrong? Correct it</button>
      </section>
    );
  }

  return (
    <section aria-label="Your payment" className="rounded-box border border-slate-300 text-left text-slate-950">
      <div className="space-y-4 p-4 sm:p-6">
        {saysPaid?.state === "notFound" ? <Notice tone="bad">We looked for {formatMoney(saysPaid.amount)} with the number {saysPaid.reference}, and it is not in our account yet. Please check the number and send it once more, or write to us.</Notice> : null}
        <div>
          <h2 className="heading text-xl">Send {formatMoney(amount)} {rest ? "in advance" : "to finish your order"}</h2>
          {rest ? <p className="mt-1 text-[15px] leading-6 text-slate-600">The rest, {formatMoney(rest)}, you pay when it arrives.</p> : null}
        </div>
        {accounts.length > 1 ? <p className="text-[15px] leading-6 text-slate-600">Choose the one that is easiest for you.</p> : null}
        {accounts.length ? <ul className="divide-y divide-slate-200 rounded-box bg-soft px-4">{accounts.map((account) => <Account key={account.number} account={account} />)}</ul> : null}
        {words ? <p className={`select-text whitespace-pre-line break-words text-[15px] leading-7 ${accounts.length ? "text-slate-600" : "font-medium"}`}>{words}</p> : null}
        {!accounts.length && !words ? <p className="text-[15px] leading-6">Please contact us for our account details.</p> : null}
        <p className="text-[15px] leading-6 text-slate-600">Write <strong className="whitespace-nowrap font-medium text-slate-950">{orderNumber}</strong> as the note of the payment, if there is a place for it.</p>
        {isOpen ? null : <button type="button" onClick={() => setIsOpen(true)} className="btn btn-primary w-full">I have sent the money</button>}
      </div>
      {isOpen ? <SentForm accounts={accounts} amount={saysPaid?.state === "waiting" ? saysPaid.amount : amount} reference={saysPaid?.reference ?? ""} order={{ orderNumber, phone }} onClose={() => setIsOpen(false)} onSaid={(says) => { setIsOpen(false); onSaid(says); }} /> : null}
    </section>
  );
}

function Account({ account: { name, title, number } }: { account: PayToAccount }) {
  const [answer, setAnswer] = useState("");
  const copy = async () => setAnswer((await copyText(number)) ? "Copied" : "Hold the number to copy it");
  return (
    <li className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm leading-6 text-slate-600">{[name, title].filter(Boolean).join(" · ")}</p>
        <p className="select-all break-words text-lg font-medium leading-7 tabular-nums">{number}</p>
        <p role="status" className="text-sm text-emerald-800">{answer}</p>
      </div>
      <button type="button" onClick={() => void copy()} aria-label={`Copy the number of ${name}`} className="link-quiet shrink-0 font-medium text-slate-950 underline">Copy</button>
    </li>
  );
}

type SentFormProps = { accounts: PayToAccount[]; amount: number; reference: string; order: { orderNumber: string; phone: string }; onClose: () => void; onSaid: (saysPaid: SaysPaid) => void };

function SentForm({ accounts, amount, reference, order, onClose, onSaid }: SentFormProps) {
  const [form, setForm] = useState({ reference, amount: String(amount), payTo: accounts.length === 1 ? accounts[0]!.number : "" });
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  // The button that opened this is gone, so people who listen to the page go on here.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sent = Number(form.amount.replace(/[^\d.]/g, ""));
    if (!sent) return setError("How much did you send?");
    setIsSending(true);
    setError("");
    try {
      const { data } = await requestStorefrontApi<{ saysPaid: SaysPaid }>("/api/orders/track/paid", { method: "POST", body: JSON.stringify({ ...order, reference: form.reference, amount: sent, payTo: form.payTo }) });
      if (data) onSaid(data.saysPaid);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We could not save this. Please try again.");
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 border-t border-slate-200 p-4 sm:p-6">
      <h3 ref={title} tabIndex={-1} className="heading text-lg outline-none">I have sent the money</h3>
      {accounts.length > 1 ? <SelectField label="Where did you send it?" value={form.payTo} onChange={(payTo) => setForm({ ...form, payTo })} options={accounts.map(({ name, number }) => [number, `${name}, ${number}`] as const)} placeholder="Choose one" required /> : null}
      <TextField label="Number of the transfer" value={form.reference} onChange={(value) => setForm({ ...form, reference: value })} required minLength={4} maxLength={60} autoComplete="off" missing="Please write the number of the transfer." hint="Your bank or wallet shows it after you send, and in its message to you. It is also called transaction ID." />
      <TextField label="How much did you send?" value={form.amount} onChange={(value) => setForm({ ...form, amount: value })} required maxLength={14} inputMode="decimal" autoComplete="off" missing="How much did you send?" />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="submit" disabled={isSending} className="btn btn-primary sm:flex-1">{isSending ? "Sending…" : "Tell the store"}</button>
        <button type="button" onClick={onClose} className="btn btn-outline">Not yet</button>
      </div>
    </form>
  );
}
