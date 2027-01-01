import { whatsappLink, say } from "@shoppilot/shared";
import { Check, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { Tick } from "../components/listParts";
import { SmallPhoto } from "../components/SmallPhoto";
import { getApiErrorMessage } from "../lib/api";
import { writingTo } from "../lib/shopperWords";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { askForMoney, saveStep } from "./saveStep";
import { cameFrom, nextStep, orderNumber, paymentText, stateName, statusTone, when } from "./steps";
import { TrackingForm } from "./TrackingForm";
import type { Order, Tracking } from "./types";
import { itemLine, orderWhatsappMessage } from "./whatsappMessage";

type OrderRowProps = {
  order: Order;
  may: { move: boolean; money: boolean };
  isChosen: boolean;
  onChoose: (isChosen: boolean) => void;
  /** The order after its step. */
  onSaved: (order: Order) => void;
  /** Shortly after a step, once it was seen: the order may leave this list now. */
  onSeen: () => void;
};

const seenAfterMs = 2000;

/** One order: who, what, how much, and the one button for what comes next. */
export function OrderRow({ order, may, isChosen, onChoose, onSaved, onSeen }: OrderRowProps) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const [isBusy, setIsBusy] = useState(false);
  const [done, setDone] = useState("");
  const [isSending, setIsSending] = useState(false);

  const step = nextStep(order);
  const isAllowed = step && (step.to === "paid" ? may.money : may.move);
  const payment = paymentText(order);
  const number = orderNumber(order);
  const whatsapp = store ? whatsappLink(order.customerPhone, { currency: store.currency, text: orderWhatsappMessage(order, { storeName: store.storeName || "our store", orderNumber: number, formatMoney, language: writingTo(store, order.shopperLanguage).language }) }) : "";

  useEffect(() => {
    if (!done) return;
    const wait = window.setTimeout(() => {
      setDone("");
      onSeen();
    }, seenAfterMs);
    return () => window.clearTimeout(wait);
    // Only a new step starts the time again, not a new function from the page.
  }, [done]);

  const take = async (tracking?: Tracking) => {
    if (!step || isBusy) return;
    if (step.to === "paid" && !(await askForMoney([order], formatMoney))) return;
    setIsBusy(true);
    try {
      onSaved(await saveStep(order, step.to, tracking));
      setIsSending(false);
      setDone(step.done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, `${number} could not be saved. Please try again.`));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <li className={`grid gap-x-6 gap-y-4 p-4 transition sm:p-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)_minmax(0,2.4fr)] lg:items-start ${isChosen ? "bg-emerald-500/10" : ""}`}>
      <div className="flex min-w-0 items-start gap-3">
        {may.move ? <Tick label={`Choose ${number}`} checked={isChosen} onChange={onChoose} className="pt-6" /> : null}
        <span className="relative shrink-0">
          <SmallPhoto src={order.items[0]?.image} className="h-16 w-[3.25rem] rounded-xl" />
          {order.items.length > 1 ? <span className="absolute -bottom-1.5 -right-1.5 rounded-full border border-zinc-950 bg-zinc-200 px-1.5 text-xs font-bold leading-5 text-zinc-950">+{order.items.length - 1}</span> : null}
        </span>
        <div className="min-w-0">
          <Link href={`/orders/${order._id}`} className="flex min-h-11 items-center font-semibold leading-6 text-strong underline-offset-4 hover:underline"><span className="min-w-0 break-words">{order.customerName || order.customerEmail || "Customer"}</span></Link>
          <p className="text-sm leading-6 text-zinc-400"><span className="whitespace-nowrap">{number}</span> · <span className="whitespace-nowrap">{when(order.createdAt)}</span>{cameFrom(order, true) ? <> · <span className="whitespace-nowrap text-zinc-300">{cameFrom(order, true)}</span></> : null}</p>
          <p className="line-clamp-2 break-words text-sm leading-6 text-zinc-300">{order.items.map(itemLine).join(", ")}</p>
          {order.gift ? <p className="text-sm leading-6 text-violet-300">Gift{order.gift.isWrapped ? ", to wrap" : ""}{order.gift.message ? ", with a card" : ""}</p> : null}
          {order.cameBackBefore ? <p className="text-sm leading-6 text-amber-200">{order.cameBackBefore === 1 ? say("A parcel") : say`${order.cameBackBefore} parcels`} of theirs came back before</p> : null}
          {order.deliveryNote ? <p className="line-clamp-1 text-sm leading-6 text-amber-200">Note: {order.deliveryNote}</p> : null}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-3 lg:block">
        <p className="text-base font-semibold text-strong">{formatMoney(order.totalAmount)}</p>
        <p className={`text-sm leading-6 ${payment.tone}`}>{payment.text}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        <p role="status" className={`mr-auto text-sm font-semibold lg:mr-0 lg:w-full lg:text-right ${done ? "text-emerald-300" : statusTone[order.status]}`}>
          {done ? <span className="inline-flex items-center gap-1"><Check aria-hidden="true" className="h-4 w-4" /> {done}</span> : stateName(order)}
        </p>
        {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Write to ${order.customerName} on WhatsApp`} className="grid h-11 w-11 place-items-center rounded-xl border border-zinc-700 text-zinc-300 transition hover:border-emerald-500 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"><MessageCircle aria-hidden="true" className="h-5 w-5" /></a> : null}
        {step && isAllowed && !done ? (
          <button type="button" disabled={isBusy} aria-label={`${step.button}: ${number}`} aria-expanded={step.to === "shipped" ? isSending : undefined} onClick={() => (step.to === "shipped" ? setIsSending((open) => !open) : void take())} className="min-h-11 min-w-32 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:opacity-60">{isBusy ? "Saving…" : step.button}</button>
        ) : <Link href={`/orders/${order._id}`} aria-label={`Open ${number}`} className="inline-flex min-h-11 min-w-32 items-center justify-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Open</Link>}
      </div>

      {isSending && step?.to === "shipped" ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 lg:col-span-3">
          <TrackingForm tracking={order.tracking} button="It is sent" isBusy={isBusy} onSave={(tracking) => void take(tracking)} onCancel={() => setIsSending(false)} />
        </div>
      ) : null}
    </li>
  );
}
