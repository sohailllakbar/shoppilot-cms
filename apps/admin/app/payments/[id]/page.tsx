"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { PaymentActionResponse, PaymentDetailResponse, PaymentTransaction } from "../types";

const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatStatus = (status: string) => status.replaceAll("_", " ");

export default function PaymentDetailPage() {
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
      setRefundAmount(loadedPayment ? String(Math.max(0, loadedPayment.amount - loadedPayment.refundedAmount)) : "");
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
        body: JSON.stringify({ paymentReference, gatewayTransactionId, notes, internalNotes })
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
    try {
      const response = await apiFetch<PaymentActionResponse>(`/api/payments/${paymentId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      setPayment(response.data?.payment ?? null);
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update payment");
    }
  };

  const deletePayment = async () => {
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
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/payments" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to payments
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{payment?.transactionNumber ?? "Payment detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{payment?.customerEmail ?? "Loading payment transaction..."}</p>
            </div>
            {payment ? (
              <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold capitalize text-slate-700">
                {formatStatus(payment.paymentStatus)}
              </span>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading payment...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

          {payment ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Amount" value={formatMoney(payment.amount, payment.currency)} />
                <InfoCard label="Refunded" value={formatMoney(payment.refundedAmount, payment.currency)} />
                <InfoCard label="Method" value={formatStatus(payment.paymentMethod)} />
                <InfoCard label="Provider" value={formatStatus(payment.paymentProvider)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={savePayment}>
                  <h2 className="text-lg font-semibold text-slate-950">Payment details</h2>
                  <div className="mt-5 space-y-4">
                    <Input label="Payment reference" value={paymentReference} onChange={setPaymentReference} />
                    <Input label="Gateway transaction ID" value={gatewayTransactionId} onChange={setGatewayTransactionId} />
                    <Textarea label="Customer note" value={notes} onChange={setNotes} />
                    <Textarea label="Internal note" value={internalNotes} onChange={setInternalNotes} />
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="mt-5 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {isSaving ? "Saving..." : "Save details"}
                  </button>
                </form>

                <div className="space-y-4">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Payment actions</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => runAction("mark-paid", { paymentReference: paymentReference || payment.paymentReference, note: "Marked paid from admin UI." }, "Payment marked paid.")}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Mark paid
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction("mark-failed", { failureReason: failedReason, note: "Marked failed from admin UI." }, "Payment marked failed.")}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-100"
                      >
                        Mark failed
                      </button>
                    </div>
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="failedReason">
                        Failure reason
                      </label>
                      <input
                        id="failedReason"
                        value={failedReason}
                        onChange={(event) => setFailedReason(event.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                      />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Refund</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Input label="Refund amount" value={refundAmount} onChange={setRefundAmount} />
                      <Input label="Refund reference" value={refundReference} onChange={setRefundReference} />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          "mark-refunded",
                          { refundedAmount: Number(refundAmount), refundReference, note: "Refund marked from admin UI." },
                          "Payment refund recorded."
                        )
                      }
                      className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100"
                    >
                      Mark refunded
                    </button>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">Only pending, failed, or cancelled transactions can be deleted safely.</p>
                    <button
                      type="button"
                      onClick={deletePayment}
                      className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete payment
                    </button>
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

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold capitalize text-slate-950">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </div>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </div>
  );
}
