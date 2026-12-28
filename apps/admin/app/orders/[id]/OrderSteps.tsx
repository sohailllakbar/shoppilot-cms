import { Check } from "lucide-react";
import { useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { RowButton } from "../../components/simpleForm";
import { getApiErrorMessage } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import { askForMoney, saveStep } from "../saveStep";
import { nextStep, road, statusName, when } from "../steps";
import { TrackingForm } from "../TrackingForm";
import type { Order, OrderStatus, Tracking } from "../types";

const hints: Record<OrderStatus, string> = {
  pending: "Call or message the customer first. Then confirm, and they get an email.",
  confirmed: "Put everything below in the parcel. The packing slip goes with it.",
  processing: "Give it to the courier. The customer gets an email when you press “It is sent”.",
  shipped: "Did it arrive? Then press the button.",
  delivered: "This order is finished.",
  cancelled: "This order was cancelled. Its pieces are back in stock."
};

/** Where the order is on its road, and the one button for what comes next. */
export function OrderSteps({ order, may, onSaved }: { order: Order; may: { move: boolean; money: boolean }; onSaved: (order: Order) => void }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [isBusy, setIsBusy] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [other, setOther] = useState<OrderStatus | "">("");

  const step = nextStep(order);
  const at = road.indexOf(order.status);
  const day = (status: OrderStatus) => order.statusHistory?.filter((entry) => entry.status === status).at(-1)?.at ?? (status === "pending" ? order.createdAt : "");
  const { courier, number, url } = order.tracking ?? {};
  const hasTracking = Boolean(courier || number || url);
  const isCounter = order.source === "counter" && order.status === "delivered";
  const isOnTheWay = !isCounter && (order.status === "shipped" || order.status === "delivered");

  const take = async (to: OrderStatus | "paid", tracking?: Tracking) => {
    if (to === "paid" && !(await askForMoney([order], formatMoney))) return;
    if (to === "cancelled" && !(await ask({ title: "Cancel this order?", text: `Its items go back into stock${order.couponCode ? ", its coupon can be used again" : ""} and the customer is told by email.`, yes: "Cancel order", no: "Keep order", danger: true }))) return;
    setIsBusy(true);
    try {
      onSaved(await saveStep(order, to, tracking));
      setIsTracking(false);
      setOther("");
      toast.success(to === order.status ? "Saved." : to === "paid" ? "The money is written down." : `This order is now: ${statusName[to].toLowerCase()}.`);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section aria-label="Next step" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      {isCounter ? <p className="text-lg font-semibold text-strong">Sold at the counter</p> : order.status === "cancelled" ? <p className="text-lg font-semibold text-red-300">Cancelled</p> : (
        <ol className="flex">
          {road.map((status, index) => {
            const isDone = index < at || order.status === "delivered";
            const isNow = index === at && !isDone;
            return (
              <li key={status} aria-current={index === at ? "step" : undefined} className="relative min-w-0 flex-1 text-center">
                {index ? <span aria-hidden="true" className={`absolute right-1/2 top-3.5 h-0.5 w-full ${index <= at ? "bg-emerald-500" : "bg-zinc-800"}`} /> : null}
                <span className={`relative z-10 mx-auto grid h-7 w-7 place-items-center rounded-full border-2 ${isDone ? "border-emerald-500 bg-emerald-500 text-zinc-950" : isNow ? "border-emerald-400 bg-zinc-950" : "border-zinc-700 bg-zinc-950"}`}>
                  {isDone ? <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3} /> : isNow ? <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> : null}
                </span>
                <span className={`mt-2 block px-0.5 text-xs font-semibold leading-4 sm:text-sm ${index === at ? "text-strong" : isDone ? "text-zinc-300" : "text-zinc-500"}`}>{statusName[status]}</span>
                {index <= at && day(status) ? <span className="mt-0.5 hidden text-xs leading-5 text-zinc-500 sm:block">{when(day(status))}</span> : null}
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-5 text-base leading-7 text-zinc-300">{step?.to === "paid" ? (order.paymentMethod === "cash_on_delivery" ? "It has arrived. Has the courier given you the cash?" : "It has arrived, but it is not paid yet.") : isCounter ? "It is paid and taken along. The pieces have left your stock." : hints[order.status]}</p>

      {step && (step.to === "paid" ? may.money : may.move) ? (
        step.to === "shipped" ? <div className="mt-4"><TrackingForm tracking={order.tracking} button="It is sent" isBusy={isBusy} onSave={(tracking) => void take("shipped", tracking)} /></div>
        : <button type="button" disabled={isBusy} onClick={() => void take(step.to)} className="mt-4 min-h-12 w-full rounded-xl bg-emerald-500 px-8 text-base font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:opacity-60 sm:w-auto">{isBusy ? "Saving…" : step.to === "paid" ? `${step.button}: ${formatMoney(order.totalAmount)}` : step.button}</button>
      ) : null}

      {isOnTheWay ? (
        <div className="mt-5 border-t border-zinc-800 pt-4">
          {isTracking ? <TrackingForm tracking={order.tracking} button="Save" isBusy={isBusy} onSave={(tracking) => void take(order.status, tracking)} onCancel={() => setIsTracking(false)} /> : (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm leading-6 text-zinc-300">
              <p className="min-w-0 break-words">{hasTracking ? <>{courier ? `With ${courier}. ` : ""}{number ? `Tracking number: ${number}. ` : ""}{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-400 underline underline-offset-4">Follow it</a> : null}</> : "No tracking number yet."}</p>
              {may.move ? <RowButton onClick={() => setIsTracking(true)}>{hasTracking ? "Change" : "Add a tracking number"}</RowButton> : null}
            </div>
          )}
        </div>
      ) : null}

      {may.move ? (
        <details className="mt-4 border-t border-zinc-800 pt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 transition hover:text-strong">Something else happened</summary>
          <div className="flex flex-col gap-3 pb-1 pt-2 sm:flex-row">
            <select aria-label="Where the order is" value={other} onChange={(event) => setOther(event.target.value as OrderStatus | "")} className="h-12 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:w-64">
              <option value="">Set it to…</option>
              {[...road, "cancelled" as const].filter((status) => status !== order.status).map((status) => <option key={status} value={status}>{statusName[status]}</option>)}
            </select>
            <RowButton danger={other === "cancelled"} disabled={!other || isBusy} onClick={() => other && void take(other)}>{other === "cancelled" ? "Cancel this order" : "Save"}</RowButton>
          </div>
        </details>
      ) : null}
    </section>
  );
}
