"use client";

import { paymentOptions } from "@shoppilot/shared";
import { MessageCircle, MessagesSquare, Phone, Store, type LucideIcon } from "lucide-react";
import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import useSWR from "swr";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormSection } from "../../components/formParts";
import { ListPage, PageHead } from "../../components/listParts";
import { Area, Input, Toggle } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser, getToken } from "../../lib/auth";
import { refreshData } from "../../lib/useData";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { channelName, emptyDraft, keepDraft, missingIn, orderBody, quoteBody, readDraft, type Channel, type Draft, type Field, type Quote, type TakenOrder } from "./byHand";
import { ChooseProducts } from "./ChooseProducts";
import { OrderTaken } from "./OrderTaken";
import { Who } from "./Who";

export default function NewOrderPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <MayWrite />
      </AdminLayout>
    </AuthGuard>
  );
}

/** Somebody who may only look gets a word about it, not a form that fails at the end. */
const MayWrite = () => (getStoredUser()?.staffTier === "viewer" ? <ListPage><PageHead title="New order" back={["All orders", "/orders"]}>You may look at orders, but not write one. Ask the owner for the Staff level.</PageHead></ListPage> : <NewOrder />);

const icons: Record<Channel, LucideIcon> = { whatsapp: MessageCircle, phone: Phone, social: MessagesSquare, counter: Store };
const channels = Object.keys(channelName) as Channel[];
const lastChannel = "order-by-hand-from";
const readChannel = () => channels.find((channel) => channel === window.localStorage.getItem(lastChannel)) ?? "whatsapp";
const atCounter = [{ value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "bank_transfer", label: "Bank transfer" }];
const choice = (isOn: boolean) => `inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${isOn ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`;

function NewOrder() {
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayMoney = tier === "owner" || tier === "manager";
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const [draft, setDraft] = useState<Draft>(() => readDraft() ?? emptyDraft(readChannel()));
  const [problem, setProblem] = useState<{ field: Field | ""; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [taken, setTaken] = useState<TakenOrder | null>(null);

  const isCounter = draft.from === "counter";
  const ways = isCounter ? atCounter : paymentOptions(store);
  // What was chosen for a parcel may not exist at the counter, and the other way round.
  const pay = ways.some(({ value }) => value === draft.pay) ? draft.pay : ways[0]?.value ?? "";
  const order = { ...draft, pay };
  const change = (changes: Partial<Draft>) => {
    setDraft((now) => ({ ...now, ...changes }));
    setProblem(null);
  };
  useEffect(() => keepDraft(draft), [draft]);

  const asked = useDeferredValue(draft.lines.length && pay ? JSON.stringify(quoteBody(order)) : "");
  const quote = useSWR(asked ? ["/api/orders/by-hand/quote", getToken(), asked] : null, async ([path, , body]) => (await apiFetch<Quote>(path, { method: "POST", body })).data as Quote, { keepPreviousData: true, dedupingInterval: 2000, shouldRetryOnError: false });
  const sum = draft.lines.length ? quote.data : undefined;
  const sumProblem = quote.error ? getApiErrorMessage(quote.error, "The sum could not be worked out. Please check your internet.") : sum?.problem ?? "";
  const pieces = draft.lines.reduce((count, line) => count + line.quantity, 0);
  // A gift card can pay for everything. Then nobody has to choose how.
  const isCovered = Boolean(sum?.credits.length) && sum?.toPay === 0;
  const isSettled = !quote.isLoading && !quote.isValidating && asked === JSON.stringify(quoteBody(order));

  const startAgain = () => {
    setDraft(emptyDraft(draft.from));
    setTaken(null);
    setProblem(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    const missing = missingIn(order);
    if (missing) {
      setProblem(missing);
      const place = document.querySelector(`[data-field="${missing.field}"]`);
      place?.scrollIntoView({ block: "center", behavior: "smooth" });
      place?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
      return;
    }
    setIsSaving(true);
    setProblem(null);
    try {
      const { data } = await apiFetch<{ order: TakenOrder }>("/api/orders/by-hand", { method: "POST", body: JSON.stringify(orderBody(order, isSettled ? sum : undefined)) });
      if (!data) throw new Error("No answer");
      window.localStorage.setItem(lastChannel, draft.from);
      keepDraft(null);
      setTaken(data.order);
      for (const path of ["/api/orders", "/api/products", "/api/analytics", "/api/gift-cards"]) void refreshData(path);
    } catch (cause) {
      setProblem({ field: "", text: getApiErrorMessage(cause, "The order could not be saved. Please try again. It is not lost, and it will not be there twice.") });
      void quote.mutate();
    } finally {
      setIsSaving(false);
    }
  };

  if (taken) return <OrderTaken order={taken} onNext={startAgain} />;
  const problemOf = (field: Field) => (problem?.field === field ? problem.text : undefined);

  return (
    <form onSubmit={(event) => void save(event)} noValidate>
      <ListPage>
        <PageHead title="New order" back={["All orders", "/orders"]}>For everybody who does not order in your store. Prices, offers and stock are the same.</PageHead>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="min-w-0 space-y-6">
            <div role="radiogroup" aria-label="Where does it come from?" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:[&>*]:flex-1">
              {channels.map((channel) => {
                const Icon = icons[channel];
                return <button key={channel} type="button" role="radio" aria-checked={draft.from === channel} onClick={() => change({ from: channel })} className={choice(draft.from === channel)}><Icon aria-hidden="true" className="h-4 w-4 shrink-0" />{channelName[channel]}</button>;
              })}
            </div>

            <div data-field="lines">
              <FormSection title="What do they want?">
                {problemOf("lines") ? <p role="alert" className="text-sm font-semibold text-red-300">{problemOf("lines")}</p> : null}
                <ChooseProducts lines={draft.lines} onChange={(lines) => change({ lines })} />
              </FormSection>
            </div>
          </div>

          <div className="min-w-0 space-y-6">
            <FormSection title={isCounter ? "Who is it? You can leave this empty" : "Who is it for?"}>
              <Who draft={draft} problems={{ phone: problemOf("phone"), name: problemOf("name") }} onChange={change} />
              {isCounter ? null : (
                <>
                  <div data-field="address">
                    <Area label="Address" rows={2} value={draft.address} onChange={(address) => change({ address })} />
                    {problemOf("address") ? <p className="mt-1.5 text-sm leading-6 text-red-300">{problemOf("address")}</p> : null}
                  </div>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">City</span>
                    <input list="delivery-cities" autoComplete="off" value={draft.city} onChange={(event) => change({ city: event.target.value })} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm" />
                    <datalist id="delivery-cities">{sum?.cities.map((city) => <option key={city} value={city.replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase())} />)}</datalist>
                  </label>
                </>
              )}
            </FormSection>

            <FormSection title={isCounter ? "How do they pay?" : "How will they pay?"}>
              {isCovered ? <p className="text-sm font-semibold leading-6 text-emerald-300">The gift card pays for everything.</p> : ways.length ? (
                <div role="radiogroup" aria-label="Way to pay" className="flex flex-wrap gap-2 [&>*]:flex-1">
                  {ways.map(({ value, label }) => <button key={value} type="button" role="radio" aria-checked={pay === value} onClick={() => change({ pay: value })} className={choice(pay === value)}>{label}</button>)}
                </div>
              ) : store ? <p className="text-sm leading-6 text-amber-300">Your store has no way to pay yet. Choose one in Settings → Store settings.</p> : null}
              {!isCounter && !isCovered && pay === "bank_transfer" && mayMoney ? <Toggle label="The money is already here" checked={draft.isPaid} onChange={(isPaid) => change({ isPaid })} /> : null}
              <details open={Boolean(draft.code || draft.giftCard || draft.less || draft.note || draft.email) || problem?.field === "email" || undefined} className="group">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 hover:text-strong">{isCounter ? "A code, a gift card, a special price or an email" : "A code, a gift card, a special price, a note or an email"}</summary>
                <div className="mt-2 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Discount code" value={draft.code} onChange={(code) => change({ code: code.toUpperCase() })} autoComplete="off" />
                    <div data-field="giftCard"><Input label="Gift card" placeholder="GC-…" value={draft.giftCard} onChange={(giftCard) => change({ giftCard: giftCard.toUpperCase() })} autoComplete="off" problem={problemOf("giftCard")} /></div>
                  </div>
                  {mayMoney ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input label="Something off" numeric placeholder="0" value={draft.less} onChange={(less) => change({ less })} />
                      <Input label="Why" placeholder="Special price" value={draft.lessReason} onChange={(lessReason) => change({ lessReason })} hint="The customer reads this." />
                    </div>
                  ) : null}
                  {isCounter ? null : <Area label="Note for the courier" rows={2} value={draft.note} onChange={(note) => change({ note: note.slice(0, 300) })} />}
                  <div data-field="email"><Input label="Email" type="email" value={draft.email} onChange={(email) => change({ email })} autoComplete="off" problem={problemOf("email")} hint="Then they get the usual emails too." /></div>
                </div>
              </details>
            </FormSection>

            {sum ? <Sum sum={sum} isCounter={isCounter} isOld={!isSettled} formatMoney={formatMoney} /> : null}
          </div>
        </div>
      </ListPage>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:left-[304px]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          {problem?.text || sumProblem ? <p role="alert" className="mb-2 text-sm font-semibold leading-6 text-red-300">{problem?.text || sumProblem}</p> : null}
          <div className="flex items-center justify-between gap-4">
            <p aria-live="polite" className="min-w-0 text-sm leading-5 text-zinc-400">
              {pieces ? <><strong className={`block text-lg font-semibold leading-6 text-strong transition-opacity ${isSettled ? "" : "opacity-60"}`}>{sum ? formatMoney(sum.toPay) : "…"}</strong>{sum?.credits.length ? "left to pay" : sum?.cityNeeded ? "without delivery" : `${pieces} ${pieces === 1 ? "piece" : "pieces"}`}</> : "Nothing chosen yet"}
            </p>
            <button type="submit" disabled={isSaving} className="min-h-12 shrink-0 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-400">{isSaving ? "Saving…" : isCounter ? "Paid and taken" : "Take the order"}</button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Sum({ sum, isCounter, isOld, formatMoney }: { sum: Quote; isCounter: boolean; isOld: boolean; formatMoney: (value: number) => string }) {
  const rows: Array<[label: string, amount: string]> = [
    ["Products", formatMoney(sum.subtotal)],
    ...sum.discountLines.map(({ label, amount }): [string, string] => [label, `− ${formatMoney(amount)}`]),
    ...(isCounter ? [] : [["Delivery", sum.cityNeeded ? "Write the city" : sum.deliveryFee ? formatMoney(sum.deliveryFee) : "Free"] as [string, string]]),
    ...sum.taxLines.map(({ label, amount, included }): [string, string] => [included ? `${label}, already inside` : label, formatMoney(amount)])
  ];
  return (
    <section aria-label="The sum" aria-busy={isOld} className={`rounded-3xl border border-zinc-800 bg-zinc-950 p-4 transition-opacity sm:p-6 ${isOld ? "opacity-60" : ""}`}>
      <dl className="space-y-2 text-sm leading-6">
        {rows.map(([label, amount], index) => <div key={`${label}-${index}`} className="flex justify-between gap-4"><dt className="min-w-0 break-words text-zinc-400">{label}</dt><dd className="shrink-0 font-semibold text-zinc-200">{amount}</dd></div>)}
        {sum.freeGift ? <div className="flex justify-between gap-4"><dt className="text-zinc-400">{sum.freeGift.name}</dt><dd className="font-semibold text-emerald-300">Free gift</dd></div> : null}
        <div className="flex items-baseline justify-between gap-4 border-t border-zinc-800 pt-3"><dt className="text-base font-semibold text-strong">Total</dt><dd className={sum.credits.length ? "font-semibold text-strong" : "text-xl font-semibold text-strong"}>{formatMoney(sum.totalAmount)}</dd></div>
        {sum.credits.map(({ end, amount, left }) => <div key={end} className="flex justify-between gap-4"><dt className="text-zinc-400">Gift card …{end}{left > amount ? `, ${formatMoney(left - amount)} stay on it` : ""}</dt><dd className="shrink-0 font-semibold text-emerald-300">− {formatMoney(amount)}</dd></div>)}
        {sum.credits.length ? <div className="flex items-baseline justify-between gap-4"><dt className="text-base font-semibold text-strong">Left to pay</dt><dd className="text-xl font-semibold text-strong">{formatMoney(sum.toPay)}</dd></div> : null}
      </dl>
      {sum.estimatedDays && !isCounter ? <p className="mt-3 text-sm leading-6 text-zinc-400">It arrives in about {sum.estimatedDays}.</p> : null}
    </section>
  );
}
