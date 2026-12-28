"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead, primaryButton } from "../../components/listParts";
import { NotesBox } from "../../components/NotesBox";
import { Input, RowButton } from "../../components/simpleForm";
import { addressOf } from "../../customers/customerText";
import { ListRow, Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { refreshData, useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { when } from "../../orders/steps";
import { methodText, paymentState } from "../paymentText";
import type { PaymentResponse, PaymentTransaction } from "../types";

export default function PaymentPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <PaymentDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

type Send = (path: string, change: object, done: string) => Promise<boolean>;

function PaymentDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayChange = tier === "owner" || tier === "manager";
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, mutate } = useData<PaymentResponse>(`/api/payments/${id}`);
  const payment = data?.payment._id === id ? data.payment : null;

  const send: Send = async (path, change, done) => {
    setIsBusy(true);
    try {
      const { data: saved } = await apiFetch<PaymentResponse>(`/api/payments/${id}${path}`, { method: "PATCH", body: JSON.stringify(change) });
      if (saved) void mutate(saved, { revalidate: false });
      // The order and its invoice follow the payment.
      for (const list of ["/api/payments?", "/api/orders", "/api/invoices"]) void refreshData(list);
      toast.success(done);
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!(await ask({ title: "Delete this payment?", text: "You cannot undo this. Do it only for money that never arrived.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/payments/${id}`, { method: "DELETE" });
      void refreshData("/api/payments?");
      toast.success("The payment was deleted.");
      router.replace("/payments");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The payment could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  const mayDelete = mayChange && payment && ["pending", "authorized", "failed", "cancelled"].includes(payment.paymentStatus);
  const numbers = [payment?.paymentReference, payment?.gatewayTransactionId].filter(Boolean);

  return (
    <ListPage>
      <PageHead title={payment ? formatMoney(payment.amount, payment.currency) : "Payment"} back={["All payments", "/payments"]}>
        {payment ? `${payment.customerName || payment.customerEmail} · ${when(payment.transactionDate)} · ${payment.transactionNumber}` : null}
      </PageHead>

      <ListState error={error} problem="This payment could not load. Please try again." onRetry={() => void mutate()} isLoading={!payment} isEmpty={false} empty={null}>
        {payment ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <section aria-label="The money" className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
                <h2 className={`text-xl font-semibold ${paymentState[payment.paymentStatus].tone}`}>{paymentState[payment.paymentStatus].text}</h2>
                <dl className="space-y-1.5 text-base leading-7">
                  <Line label="How they pay" value={methodText[payment.paymentMethod] ?? "Another way"} />
                  {numbers.length ? <Line label="Number of the payment" value={numbers.join(" · ")} /> : null}
                  {payment.refundedAmount > 0 ? <Line label="Given back" value={[formatMoney(payment.refundedAmount, payment.currency), payment.refundedAt ? when(payment.refundedAt) : "", payment.refundReference].filter(Boolean).join(" · ")} /> : null}
                  {payment.failureReason ? <Line label="Why it failed" value={payment.failureReason} /> : null}
                </dl>
                {mayChange ? <NextStep key={`${payment._id}-${payment.paymentStatus}-${payment.refundedAmount}`} payment={payment} isBusy={isBusy} onSend={send} /> : null}
              </section>
            </div>

            <div className="min-w-0 space-y-6">
              <Panel title="It belongs to">
                <ul className="divide-y divide-zinc-800">
                  {payment.orderId ? <ListRow href={`/orders/${payment.orderId}`} title="The order" text={`ORD-${payment.orderId.slice(-6).toUpperCase()}`} end="See it" /> : null}
                  {payment.invoiceId ? <ListRow href={`/invoices/${payment.invoiceId}`} title="The invoice" text="" end="See it" /> : null}
                  <ListRow href={addressOf(payment) || undefined} title={payment.customerName || "The customer"} text={payment.customerEmail || payment.customerPhone} end={addressOf(payment) ? "See more" : null} />
                </ul>
              </Panel>
              {mayChange ? <NotesBox key={payment._id} value={payment.internalNotes || payment.notes} placeholder="Paid by the brother, from his own account." isBusy={isBusy} onSave={(internalNotes) => send("", { internalNotes }, "Saved.")} /> : null}
              {mayDelete ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this payment</RowButton></div> : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-wrap justify-between gap-x-4">
    <dt className="text-zinc-400">{label}</dt>
    <dd className="min-w-0 break-words text-zinc-100">{value}</dd>
  </div>
);

/** Money on its way: did it arrive? Money that is here: give some of it back. */
function NextStep({ payment, isBusy, onSend }: { payment: PaymentTransaction; isBusy: boolean; onSend: Send }) {
  const { formatMoney } = useMoney();
  const left = Math.max(0, Math.round((payment.amount - payment.refundedAmount) * 100) / 100);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [hasFailed, setHasFailed] = useState(false);
  const [amount, setAmount] = useState(String(left));
  const big = `${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`;

  if (payment.paymentStatus === "pending" || payment.paymentStatus === "authorized") {
    return (
      <div className="space-y-5 border-t border-zinc-800 pt-5">
        {hasFailed ? (
          <>
            <Input label="What went wrong?" placeholder="The bank said no." value={reason} onChange={setReason} />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={isBusy || !reason.trim()} onClick={() => void onSend("/mark-failed", { failureReason: reason.trim() }, "Written down as failed.")} className={big}>It failed</button>
              <RowButton disabled={isBusy} onClick={() => setHasFailed(false)}>Go back</RowButton>
            </div>
          </>
        ) : (
          <>
            <Input label="Number of the payment" hint="You can leave this empty." value={reference} onChange={setReference} />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={isBusy} onClick={() => void onSend("/mark-paid", { paymentReference: reference.trim() }, "The money is here.")} className={big}>The money is here</button>
              <RowButton disabled={isBusy} onClick={() => setHasFailed(true)}>It failed</RowButton>
            </div>
          </>
        )}
      </div>
    );
  }

  if (!["paid", "verified", "partially_refunded"].includes(payment.paymentStatus) || left <= 0) return null;
  const typed = Number(amount);
  const problem = !amount || Number.isNaN(typed) || typed <= 0 ? "Please type an amount." : typed > left ? `It cannot be more than ${formatMoney(left, payment.currency)}.` : "";
  return (
    <details className="border-t border-zinc-800 pt-2">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-emerald-400">Give money back</summary>
      <div className="space-y-5 pt-3">
        <p className="text-sm leading-6 text-zinc-400">Send it yourself, then write it down here. Did the customer ask for a return? Then do it on that return, and both are right.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="How much?" problem={problem} numeric value={amount} onChange={setAmount} />
          <Input label="Number of the transfer" hint="You can leave this empty." value={reference} onChange={setReference} />
        </div>
        <button type="button" disabled={isBusy || Boolean(problem)} onClick={() => void onSend("/mark-refunded", { refundedAmount: typed, refundReference: reference.trim() }, `${formatMoney(typed, payment.currency)} given back.`)} className={big}>I gave it back</button>
      </div>
    </details>
  );
}
