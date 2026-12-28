import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { Input } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { PaymentTransaction } from "../../payments/types";
import { isMoneyMissing, paymentText } from "../steps";
import type { Order, OrderDetailResponse } from "../types";

const methodName = { cash_on_delivery: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card" };

/** What the customer pays, and whether the money is there. */
export function OrderPayment({ order, mayMoney, onSaved }: { order: Order; mayMoney: boolean; onSaved: (order: Order) => void }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [reference, setReference] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const payment = paymentText(order);
  const method = methodName[order.paymentMethod] ?? order.paymentMethod;

  // The payment records behind this order. The page works without them, so a failure stays quiet.
  useEffect(() => {
    let isCurrent = true;
    apiFetch<{ payments: PaymentTransaction[] }>(`/api/payments/order/${order._id}`)
      .then(({ data }) => isCurrent && setPayments(data?.payments ?? []))
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [order._id, order.paymentStatus]);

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

  const received = payments.find(({ paymentStatus }) => paymentStatus !== "cancelled" && paymentStatus !== "failed");
  const mayUndo = mayMoney && order.paymentStatus === "paid" && payments.some((each) => each.paymentStatus === "paid" && each.metadata?.source === "order_page" && !each.refundedAmount);
  const lines: Array<[label: string, amount: number]> = [
    ["Products", order.subtotal],
    ...(order.discount ? [[order.couponCode ? `Discount (coupon ${order.couponCode})` : "Discount", -order.discount] as [string, number]] : []),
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
          {order.refundedAmount ? <div className="flex justify-between gap-3 text-zinc-400"><dt>Given back to the customer</dt><dd className="text-zinc-200">{formatMoney(order.refundedAmount)}</dd></div> : null}
        </dl>
        {isMoneyMissing(order) && mayMoney ? (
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
              <button type="submit" disabled={isBusy} className="min-h-11 w-full rounded-xl border border-emerald-500/60 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-60">{isBusy ? "Saving…" : `I have ${formatMoney(order.totalAmount)}`}</button>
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
