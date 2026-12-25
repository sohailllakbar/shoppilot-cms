"use client";

import Link from "next/link";
import { ArrowLeft, Banknote, RefreshCw, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType, FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { PaymentActionResponse, PaymentDetailResponse, PaymentTransaction } from "../types";
import { ask } from "../../components/AskWindow";

const formatStatus = (status: string) => status.replaceAll("_", " ");

const parseMoneyInput = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  authorized: "border-sky-500/50 bg-sky-500/10 text-sky-300",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  verified: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  failed: "border-red-500/50 bg-red-500/10 text-red-400",
  cancelled: "border-zinc-600 bg-zinc-800 text-zinc-400",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-300",
  partially_refunded: "border-fuchsia-500/50 bg-fuchsia-500/10 text-fuchsia-300",
};

export default function PaymentDetailPage() {
  const { formatMoney } = useMoney();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const paymentId = params.id;

  const [payment, setPayment] = useState<PaymentTransaction | null>(null);
  const [paymentReference, setPaymentReference] = useState("");
  const [gatewayTransactionId, setGatewayTransactionId] = useState("");
  const [notes, setNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [failedReason, setFailedReason] = useState("Manual failed payment update.");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isActionSaving, setIsActionSaving] = useState(false);

  const remainingRefundable = useMemo(() => {
    if (!payment) return 0;
    return Math.max(0, payment.amount - payment.refundedAmount);
  }, [payment]);

  const refundValue = parseMoneyInput(refundAmount);
  const refundInvalid = !payment || refundValue <= 0 || refundValue > remainingRefundable;

  const loadPayment = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiFetch<PaymentDetailResponse>(`/api/payments/${paymentId}`);
      const loadedPayment = response.data?.payment ?? null;

      setPayment(loadedPayment);
      setPaymentReference(loadedPayment?.paymentReference ?? "");
      setGatewayTransactionId(loadedPayment?.gatewayTransactionId ?? "");
      setNotes(loadedPayment?.notes ?? "");
      setInternalNotes(loadedPayment?.internalNotes ?? "");
      setRefundAmount(
        loadedPayment
          ? String(Math.max(0, loadedPayment.amount - loadedPayment.refundedAmount))
          : "",
      );
      setRefundReference(loadedPayment?.refundReference ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load payment");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPayment();
  }, [paymentId]);

  const savePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch<PaymentDetailResponse>(`/api/payments/${paymentId}`, {
        method: "PATCH",
        body: JSON.stringify({ paymentReference, gatewayTransactionId, notes, internalNotes }),
      });

      setPayment(response.data?.payment ?? null);
      setMessage("Payment details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update payment");
    } finally {
      setIsSaving(false);
    }
  };

  const runAction = async (path: string, body: Record<string, unknown>, successMessage: string) => {
    setMessage("");
    setError("");
    setIsActionSaving(true);

    try {
      const response = await apiFetch<PaymentActionResponse>(`/api/payments/${paymentId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });

      setPayment(response.data?.payment ?? null);
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update payment");
    } finally {
      setIsActionSaving(false);
    }
  };

  const deletePayment = async () => {
    if (!(await ask({ title: "Delete this payment?", text: "You cannot undo this. Do it only for a payment that never arrived. A payment that was received cannot be deleted.", yes: "Delete", danger: true }))) return;

    setMessage("");
    setError("");

    try {
      await apiFetch(`/api/payments/${paymentId}`, { method: "DELETE" });
      router.replace("/payments");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete payment");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 transition hover:text-emerald-400"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to payments
                </Link>

                <p className="font-admin-mono mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Finance / Payment Detail
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {payment?.transactionNumber ?? "Payment Detail"}
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  {payment?.customerEmail ?? "Loading payment transaction details..."}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 sm:justify-end">
                <button
                  type="button"
                  onClick={() => void loadPayment()}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Reload
                </button>

                {payment ? (
                  <span
                    className={`inline-flex h-11 items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${statusStyles[payment.paymentStatus] ?? "border-zinc-700 bg-zinc-800 text-zinc-400"}`}
                  >
                    {formatStatus(payment.paymentStatus)}
                  </span>
                ) : null}
              </div>
            </div>

            {payment ? (
              <div className="grid gap-3 border-t border-zinc-800 bg-zinc-900/60 p-5 sm:grid-cols-2 xl:grid-cols-4">
                <HeaderStat label="Customer" value={payment.customerName || "Unknown"} />
                <HeaderStat label="Method" value={formatStatus(payment.paymentMethod)} />
                <HeaderStat label="Provider" value={formatStatus(payment.paymentProvider)} />
                <HeaderStat
                  label="Remaining Refund"
                  value={formatMoney(remainingRefundable, payment.currency)}
                  number
                />
              </div>
            ) : null}
          </section>

          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">
              Loading payment...
            </div>
          ) : null}

          {error ? (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">
              {error}
            </div>
          ) : null}
          {message ? (
            <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-sm font-semibold text-emerald-400">
              {message}
            </div>
          ) : null}

          {payment ? (
            <>
              <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
                <InfoCard
                  icon={Wallet}
                  label="Amount"
                  value={formatMoney(payment.amount, payment.currency)}
                  number
                />
                <InfoCard
                  icon={RefreshCw}
                  label="Refunded"
                  value={formatMoney(payment.refundedAmount, payment.currency)}
                  number
                  muted={payment.refundedAmount <= 0}
                />
                <InfoCard
                  icon={CreditCardIcon}
                  label="Method"
                  value={formatStatus(payment.paymentMethod)}
                />
                <InfoCard
                  icon={ShieldCheck}
                  label="Provider"
                  value={formatStatus(payment.paymentProvider)}
                />
              </section>

              <section className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(460px,1.05fr)]">
                <form
                  className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl"
                  onSubmit={savePayment}
                >
                  <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                    <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                      Payment Details
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      Update references, gateway ID, and notes for this transaction.
                    </p>
                  </div>

                  <div className="space-y-5 p-5 sm:p-6">
                    <Input
                      label="Payment Reference"
                      value={paymentReference}
                      onChange={setPaymentReference}
                    />
                    <Input
                      label="Gateway Transaction ID"
                      value={gatewayTransactionId}
                      onChange={setGatewayTransactionId}
                    />
                    <Textarea label="Customer Note" value={notes} onChange={setNotes} />
                    <Textarea
                      label="Internal Note"
                      value={internalNotes}
                      onChange={setInternalNotes}
                    />

                    <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-zinc-500">
                        Save manual references and notes without changing payment status.
                      </p>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="h-11 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500 sm:w-auto"
                      >
                        {isSaving ? "Saving..." : "Save Details"}
                      </button>
                    </div>
                  </div>
                </form>

                <div className="space-y-5">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                        Payment Actions
                      </h2>
                      <p className="mt-1 text-sm text-zinc-400">
                        Use these actions carefully. They update transaction status.
                      </p>
                    </div>

                    <div className="space-y-4 p-5">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={isActionSaving}
                          onClick={() =>
                            runAction(
                              "mark-paid",
                              {
                                paymentReference: paymentReference || payment.paymentReference,
                                note: "Marked paid from admin UI.",
                              },
                              "Payment marked paid.",
                            )
                          }
                          className="min-h-[96px] rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-4 text-left text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="block text-base text-emerald-400">Mark Paid</span>
                          <span className="mt-2 block text-xs font-medium leading-5 text-emerald-200/70">
                            Confirm this payment as received.
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isActionSaving || !failedReason.trim()}
                          onClick={() =>
                            runAction(
                              "mark-failed",
                              { failureReason: failedReason, note: "Marked failed from admin UI." },
                              "Payment marked failed.",
                            )
                          }
                          className="min-h-[96px] rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="block text-base text-red-400">Mark Failed</span>
                          <span className="mt-2 block text-xs font-medium leading-5 text-red-200/70">
                            Record this transaction as failed.
                          </span>
                        </button>
                      </div>

                      <Input
                        label="Failure Reason"
                        value={failedReason}
                        onChange={setFailedReason}
                      />
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">
                        Refund
                      </h2>
                      <p className="mt-1 text-sm text-zinc-400">
                        Remaining refundable amount:{" "}
                        <span className="font-admin-mono font-semibold text-white">
                          {formatMoney(remainingRefundable, payment.currency)}
                        </span>
                      </p>
                    </div>

                    <div className="space-y-4 p-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                          label="Refund Amount"
                          value={refundAmount}
                          onChange={setRefundAmount}
                        />
                        <Input
                          label="Refund Reference"
                          value={refundReference}
                          onChange={setRefundReference}
                        />
                      </div>

                      {refundInvalid ? (
                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-semibold leading-5 text-amber-300">
                          Enter a refund amount greater than 0 and not more than the remaining
                          refundable amount.
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            "mark-refunded",
                            {
                              refundedAmount: parseMoneyInput(refundAmount),
                              refundReference,
                              note: "Refund marked from admin UI.",
                            },
                            "Payment refund recorded.",
                          )
                        }
                        disabled={isActionSaving || refundInvalid}
                        className="h-11 w-full rounded-xl border border-violet-500/50 bg-violet-500/10 px-5 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {isActionSaving ? "Updating..." : "Mark Refunded"}
                      </button>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-red-500/30 bg-red-950/20 shadow-2xl">
                    <div className="border-b border-red-500/20 px-5 py-5">
                      <h2 className="font-admin-heading text-xl font-semibold text-red-300">
                        Danger Zone
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-red-200/60">
                        Only pending, failed, or cancelled transactions can be deleted safely.
                      </p>
                    </div>

                    <div className="p-5">
                      <button
                        type="button"
                        onClick={deletePayment}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-red-500/10 px-5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 sm:w-auto"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete Payment
                      </button>
                    </div>
                  </section>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function CreditCardIcon({ className }: { className?: string }) {
  return <Banknote className={className} />;
}

function HeaderStat({
  label,
  value,
  number = false,
}: {
  label: string;
  value: string;
  number?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{label}</p>
      <p
        className={`mt-2 truncate text-sm font-semibold text-white ${number ? "font-admin-mono" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
  number = false,
  muted = false,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  number?: boolean;
  muted?: boolean;
}) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-300">{label}</p>
          <p
            className={`mt-4 truncate text-3xl font-semibold tracking-tight ${number ? "font-admin-mono" : "capitalize"} ${muted ? "text-zinc-500" : "text-white"}`}
          >
            {value}
          </p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

function Input({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
