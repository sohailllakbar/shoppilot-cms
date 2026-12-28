import { toSendNow } from "@shoppilot/shared";
import { useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { primaryButton } from "../../components/listParts";
import { RowButton } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import type { PaymentTransaction } from "../../payments/types";
import { when } from "../steps";
import type { Order, OrderDetailResponse } from "../types";

/** The customer wrote that the money is sent. Only the shop can see whether it really came. */
export function SaysPaid({ order, mayMoney, onSaved }: { order: Order; mayMoney: boolean; onSaved: (order: Order) => void }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [isBusy, setIsBusy] = useState(false);
  const says = order.saysPaid?.state === "waiting" ? order.saysPaid : null;
  const { data } = useData<{ payments: PaymentTransaction[] }>(says ? `/api/payments/order/${order._id}?at=${encodeURIComponent(says.at)}` : null);
  if (!says) return null;

  const payment = data?.payments.find(({ paymentStatus, metadata }) => paymentStatus === "pending" && metadata?.source === "shopper");
  const { payTo, usedFor } = (payment?.metadata ?? {}) as { payTo?: string; usedFor?: string };
  const away = Math.round((says.amount - toSendNow(order)) * 100) / 100;

  const answer = async (isHere: boolean) => {
    if (!payment) return;
    if (!isHere && !(await ask({ title: "Is the money not in your account?", text: "A transfer to another bank can take some hours. If you say no, the customer reads it on the page of the order, and can write the number once more.", yes: "It is not there" }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/payments/${payment._id}/${isHere ? "mark-paid" : "mark-failed"}`, { method: "PATCH", body: JSON.stringify(isHere ? {} : { failureReason: "Not in our account" }) });
      const { data: fresh } = await apiFetch<OrderDetailResponse>(`/api/orders/${order._id}`);
      if (fresh?.order) onSaved(fresh.order);
      toast.success(isHere ? "The money is written down. The customer knows it." : "Written down. The customer can send the number once more.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section aria-label="The customer says it is paid" className="space-y-4 rounded-3xl border border-sky-500/40 bg-sky-500/10 p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold leading-7 text-strong">{order.customerName.trim().split(/\s+/)[0]} says that {formatMoney(says.amount)} is sent</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-300">Look in your account, then press a button. Written: {when(says.at)}.</p>
      </div>
      <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        <div><dt className="text-zinc-400">Number of the transfer</dt><dd className="select-all break-words text-base font-semibold leading-7 text-strong">{says.reference}</dd></div>
        {payTo || says.payTo ? <div><dt className="text-zinc-400">Sent to</dt><dd className="break-words text-base leading-7 text-zinc-100">{payTo || says.payTo}</dd></div> : null}
      </dl>
      {away ? <p className="text-sm font-semibold leading-6 text-amber-300">That is {formatMoney(Math.abs(away))} {away > 0 ? "more" : "less"} than you asked for.</p> : null}
      {usedFor ? <p className="text-sm font-semibold leading-6 text-red-300">Careful: the same number was written for the order {usedFor} before.</p> : null}
      {mayMoney ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={isBusy || !payment} onClick={() => void answer(true)} className={`${primaryButton} flex-1 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none`}>The money is here</button>
          <RowButton disabled={isBusy || !payment} onClick={() => void answer(false)}>It is not there</RowButton>
        </div>
      ) : <p className="text-sm leading-6 text-zinc-300">The owner or a manager looks in the account and answers.</p>}
    </section>
  );
}
