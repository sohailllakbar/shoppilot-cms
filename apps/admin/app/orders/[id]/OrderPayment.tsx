import { discountLinesOf } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { Input } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { PaymentTransaction } from "../../payments/types";
import { cardsOf, isMoneyMissing, methodName, moneyIn, paymentText, toCollect } from "../steps";
import type { Order, OrderDetailResponse } from "../types";

/** What the customer pays, and whether the money is there. */
export function OrderPayment({ order, mayMoney, onSaved }: { order: Order; mayMoney: boolean; onSaved: (order: Order) => void }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [reference, setReference] = useState("");
  const [part, setPart] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const payment = paymentText(order);
  const method = methodName[order.paymentMethod] ?? order.paymentMethod;
  const cards = cardsOf(order);
  const isOpen = order.paymentStatus !== "paid" && order.paymentStatus !== "refunded";

  // The payment records behind this order. The page works without them, so a failure stays quiet.
  useEffect(() => {
    let isCurrent = true;
    apiFetch<{ payments: PaymentTransaction[] }>(`/api/payments/order/${order._id}`)
      .then(({ data }) => isCurrent && setPayments(data?.payments ?? []))
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [order._id, order.paymentStatus, order.paidSoFar, order.saysPaid?.state]);

  const save = async (action: "mark-paid" | "undo-payment") => {
    if (action === "undo-payment" && !(await ask({ title: "Set this order back to unpaid?", text: "Do this only when the payment was recorded by mistake. For money you gave back, record a refund instead.", yes: "Set to unpaid" }))) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<OrderDetailResponse>(`/api/orders/${order._id}/${action}`, { method: "PATCH", body: JSON.stringify(action === "mark-paid" ? { paymentReference: reference.trim() } : {}) });
      if (data?.order) onSaved(data.order);
      setReference("");
      toast.success(action === "mark-paid" ? "The money is written down." : "The order is not paid again.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The payment could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const saveAdvance = async () => {
    const amount = Number(part);
    if (!amount || amount >= toCollect(order)) return toast.error("A part is less than what is still to pay.");
    setIsBusy(true);
    try {
      const { data } = await apiFetch<OrderDetailResponse>(`/api/orders/${order._id}/advance`, { method: "POST", body: JSON.stringify({ amount, paymentReference: reference.trim() }) });
      if (data?.order) onSaved(data.order);
      setPart("");
      setReference("");
      toast.success("The part in advance is written down.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The payment could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const received = payments.find(({ paymentStatus }) => paymentStatus !== "cancelled" && paymentStatus !== "failed");
  const mayUndo = mayMoney && (order.paymentStatus === "paid" || Boolean(order.paidSoFar)) && payments.some((each) => each.paymentStatus === "paid" && ["order_page", "shopper"].includes(String(each.metadata?.source)) && !each.refundedAmount);
  const lines: Array<[label: string, amount: number]> = [
    ["Products", order.subtotal],
    ...discountLinesOf(order).map((line): [string, number] => [line.label, -line.amount]),
    ["Delivery", order.deliveryFee],
    ...(order.taxLines ?? []).map((line): [string, number] => [line.included ? `Includes ${line.label}` : line.label, line.amount])
  ];

  return (
    <Panel title="Money">
      <div className="space-y-4 p-4 sm:p-5">
        <p className="flex items-baseline justify-between gap-3 text-sm leading-6"><span className="text-zinc-300">{method}</span><span className={`font-semibold ${payment.tone}`}>{payment.text === method ? "Paid when it arrives" : payment.text}</span></p>
        <dl className="space-y-1.5 border-t border-zinc-800 pt-4 text-sm leading-6">
          {lines.map(([label, amount]) => <div key={label} className="flex justify-between gap-3 text-zinc-400"><dt className="min-w-0 break-words">{label}</dt><dd className="shrink-0 text-zinc-200">{amount < 0 ? `− ${formatMoney(-amount)}` : label === "Delivery" && !amount ? "Free" : formatMoney(amount)}</dd></div>)}
          <div className="flex justify-between gap-3 pt-2 text-base font-semibold text-strong"><dt>Total</dt><dd>{formatMoney(order.totalAmount)}</dd></div>
          {cards.map(({ card, end, amount }) => <div key={card} className="flex justify-between gap-3 text-zinc-400"><dt><Link href={`/gift-cards/${card}`} className="underline underline-offset-4 hover:text-strong">Gift card …{end}</Link></dt><dd className="text-emerald-300">− {formatMoney(amount)}</dd></div>)}
          {moneyIn(order) && (isOpen || cards.length) ? <div className="flex justify-between gap-3 text-zinc-400"><dt>{cards.length ? "Paid in money" : "Paid so far"}</dt><dd className="text-emerald-300">− {formatMoney(moneyIn(order))}</dd></div> : null}
          {order.paidSoFar && isOpen ? <div className="flex justify-between gap-3 text-base font-semibold text-strong"><dt>Still to pay</dt><dd>{formatMoney(toCollect(order))}</dd></div> : null}
          {order.refundedAmount ? <div className="flex justify-between gap-3 text-zinc-400"><dt>Given back to the customer</dt><dd className="text-zinc-200">{formatMoney(order.refundedAmount)}</dd></div> : null}
        </dl>
        {isMoneyMissing(order) && mayMoney && order.saysPaid?.state !== "waiting" ? (
          <details className="border-t border-zinc-800 pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-emerald-400">The money is already here</summary>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void save("mark-paid");
              }}
              className="space-y-3 pt-2"
            >
              <Input label={order.paymentMethod === "cash_on_delivery" ? "Receipt number, if you have one" : "Number of the transfer, if you have it"} value={reference} onChange={(value) => setReference(value.slice(0, 120))} />
              <button type="submit" disabled={isBusy} className="min-h-11 w-full rounded-xl border border-emerald-500/60 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-60">{isBusy ? "Saving…" : `I have ${formatMoney(toCollect(order))}`}</button>
            </form>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveAdvance();
              }}
              className="mt-5 flex items-end gap-2"
            >
              <div className="min-w-0 flex-1"><Input label="Or only a part of it" numeric value={part} onChange={setPart} /></div>
              <button type="submit" disabled={isBusy || !part} className="h-12 shrink-0 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-60">Save</button>
            </form>
          </details>
        ) : null}
        {received || mayUndo ? (
          <p className="flex flex-wrap gap-x-5 border-t border-zinc-800 pt-2 text-sm">
            {received ? <Link href={`/payments/${received._id}`} className="inline-flex min-h-11 items-center font-semibold text-zinc-300 underline underline-offset-4 hover:text-strong">See the payment</Link> : null}
            {mayUndo ? <button type="button" disabled={isBusy} onClick={() => void save("undo-payment")} className="min-h-11 font-semibold text-zinc-400 underline underline-offset-4 hover:text-strong disabled:opacity-60">Written down by mistake?</button> : null}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
