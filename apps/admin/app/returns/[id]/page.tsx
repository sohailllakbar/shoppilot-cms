"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { ReturnRequest, ReturnRequestActionResponse, ReturnRequestDetailResponse, ReturnRequestStatus } from "../types";
import { ask } from "../../components/AskWindow";

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  under_review: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  approved: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
  rejected: "border-red-500/50 bg-red-500/10 text-red-300",
  item_received: "border-cyan-500/50 bg-cyan-500/10 text-cyan-300",
  refund_processing: "border-indigo-500/50 bg-indigo-500/10 text-indigo-300",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-300",
  completed: "border-zinc-600 bg-zinc-800 text-zinc-300",
  cancelled: "border-rose-500/50 bg-rose-500/10 text-rose-300",
  closed: "border-zinc-600 bg-zinc-800 text-zinc-300"
};

const fallbackBadgeStyle = "border-zinc-700 bg-zinc-800 text-zinc-300";
const requestStatusOptions: ReturnRequestStatus[] = [
  "pending",
  "under_review",
  "approved",
  "rejected",
  "item_received",
  "refund_processing",
  "refunded",
  "completed",
  "cancelled",
  "closed"
];

const itemConditionOptions = ["unopened", "unused", "used", "damaged", "defective", "missing_parts", "not_received", "unknown"];
const refundMethodOptions = ["original_payment_method", "wallet", "bank_transfer", "cash", "store_credit", "manual", "other"];

const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;
const readPositiveAmount = (value: string, label: string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error(`${label} must be a positive number.`);
  return amount;
};
const readNonNegativeAmount = (value: string, label: string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new Error(`${label} must be zero or more.`);
  return amount;
};

export default function ReturnDetailPage() {
  const { formatMoney } = useMoney();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const requestId = params.id;
  const [request, setRequest] = useState<ReturnRequest | null>(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [reasonDetails, setReasonDetails] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [refundMethod, setRefundMethod] = useState("");
  const [requestStatus, setRequestStatus] = useState<ReturnRequestStatus>("under_review");
  const [approvedRefundAmount, setApprovedRefundAmount] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [itemCondition, setItemCondition] = useState("unknown");
  const [restockAllowed, setRestockAllowed] = useState(false);
  const [refundedAmount, setRefundedAmount] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [actionNote, setActionNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [runningAction, setRunningAction] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const syncForm = (loadedRequest: ReturnRequest | null) => {
    setRequest(loadedRequest);
    setCustomerPhone(loadedRequest?.customerPhone ?? "");
    setReasonDetails(loadedRequest?.reasonDetails ?? "");
    setCustomerNotes(loadedRequest?.customerNotes ?? "");
    setAdminNotes(loadedRequest?.adminNotes ?? "");
    setRefundMethod(loadedRequest?.refundMethod ?? "original_payment_method");
    setRequestStatus(loadedRequest?.requestStatus ?? "under_review");
    setApprovedRefundAmount(loadedRequest ? String(loadedRequest.approvedRefundAmount || loadedRequest.requestedRefundAmount) : "");
    setItemCondition(loadedRequest?.itemCondition ?? "unknown");
    setRestockAllowed(loadedRequest?.restockAllowed ?? false);
    setRefundedAmount(loadedRequest ? String(Math.max(0, loadedRequest.approvedRefundAmount - loadedRequest.refundedAmount)) : "");
    setRefundReference(loadedRequest?.refundReference ?? "");
  };

  const loadRequest = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ReturnRequestDetailResponse>(`/api/returns/${requestId}`);
      syncForm(response.data?.request ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load return request");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRequest();
  }, [requestId]);

  const saveRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<ReturnRequestDetailResponse>(`/api/returns/${requestId}`, {
        method: "PATCH",
        body: JSON.stringify({
          customerPhone,
          reasonDetails,
          customerNotes,
          adminNotes,
          refundMethod: refundMethod || null
        })
      });
      syncForm(response.data?.request ?? null);
      setMessage("Return request details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update return request");
    } finally {
      setIsSaving(false);
    }
  };

  const runAction = async (path: string, body: Record<string, unknown>, successMessage: string) => {
    setMessage("");
    setError("");
    setRunningAction(path);
    try {
      const response = await apiFetch<ReturnRequestActionResponse>(`/api/returns/${requestId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      syncForm(response.data?.request ?? null);
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update return request");
    } finally {
      setRunningAction("");
    }
  };

  const deleteRequest = async () => {
    if (!(await ask({ title: "Delete this return request?", text: "You cannot undo this. The order it belongs to stays, and stock and money do not change.", yes: "Delete", danger: true }))) return;

    setMessage("");
    setError("");
    setIsDeleting(true);
    try {
      await apiFetch(`/api/returns/${requestId}`, { method: "DELETE" });
      router.replace("/returns");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete return request");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <Link href="/returns" className="text-sm font-semibold text-zinc-500 transition hover:text-emerald-400">
                  Back to returns
                </Link>
                <p className="font-admin-mono mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Support / Return Detail</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{request?.requestNumber ?? "Return request detail"}</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">{request?.customerEmail ?? "Loading return/refund request..."}</p>
              </div>
              {request ? (
                <span className={`inline-flex h-11 w-fit items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(request.requestStatus)}`}>
                  {formatLabel(request.requestStatus)}
                </span>
              ) : null}
            </div>
          </section>

          {isLoading ? <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">Loading return request...</div> : null}
          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}
          {message ? <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-sm font-semibold text-emerald-400">{message}</div> : null}

          {request ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Requested" value={formatMoney(request.requestedRefundAmount, request.currency)} />
                <InfoCard label="Approved" value={formatMoney(request.approvedRefundAmount, request.currency)} />
                <InfoCard label="Refunded" value={formatMoney(request.refundedAmount, request.currency)} />
                <InfoCard label="Return status" value={formatLabel(request.returnStatus)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <form className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl" onSubmit={saveRequest}>
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Request details</h2>
                      <p className="mt-1 text-sm text-zinc-400">Update customer notes, refund method, and internal handling details.</p>
                    </div>
                    <div className="space-y-5 p-5 sm:p-6">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label="Customer phone" value={customerPhone} onChange={setCustomerPhone} />
                        <Select label="Refund method" value={refundMethod} onChange={setRefundMethod} options={refundMethodOptions} />
                      </div>
                      <Textarea label="Reason details" value={reasonDetails} onChange={setReasonDetails} />
                      <Textarea label="Customer notes" value={customerNotes} onChange={setCustomerNotes} />
                      <Textarea label="Admin notes" value={adminNotes} onChange={setAdminNotes} />
                      <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-zinc-500">Save request notes without changing lifecycle status.</p>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="h-11 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500 sm:w-auto"
                        >
                          {isSaving ? "Saving..." : "Save details"}
                        </button>
                      </div>
                    </div>
                  </form>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Returned items</h2>
                      <p className="mt-1 text-sm text-zinc-400">Products included in this return request.</p>
                    </div>
                    <div className="divide-y divide-zinc-800">
                      {request.items.map((item, index) => (
                        <div key={`${item.sku}-${index}`} className="p-5">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <p className="font-semibold text-white">{item.name}</p>
                              <p className="mt-1 text-sm text-zinc-500">{item.sku || "No SKU"} - Qty {item.quantity} - {formatLabel(item.condition)}</p>
                            </div>
                            <p className="font-admin-mono font-semibold text-white">{formatMoney(item.requestedRefundAmount || item.total, request.currency)}</p>
                          </div>
                          {item.reason ? <p className="mt-3 text-sm leading-6 text-zinc-500">{item.reason}</p> : null}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Lifecycle actions</h2>
                      <p className="mt-1 text-sm text-zinc-400">Review, approve, reject, and annotate the request.</p>
                    </div>
                    <div className="grid gap-3 p-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Select label="Manual status" value={requestStatus} onChange={(value) => setRequestStatus(value as ReturnRequestStatus)} options={requestStatusOptions} />
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("status", { requestStatus, reason: "Manual admin status update", note: actionNote }, "Return request status updated.")}
                        className="min-h-[88px] rounded-2xl border border-blue-500/50 bg-blue-500/10 px-4 py-3 text-left text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "status" ? "Updating..." : "Update status"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            const amount = readNonNegativeAmount(approvedRefundAmount, "Approved refund amount");
                            void runAction("approve", { approvedRefundAmount: amount, adminNotes, refundMethod: refundMethod || null, restockAllowed, note: actionNote || "Approved from admin UI." }, "Return request approved.");
                          } catch (amountError) {
                            setMessage("");
                            setError(amountError instanceof Error ? amountError.message : "Enter a valid approved refund amount.");
                          }
                        }}
                        className="min-h-[88px] rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-left text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "approve" ? "Approving..." : "Approve request"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction) || !rejectionReason.trim()}
                        onClick={() => runAction("reject", { rejectionReason, adminNotes, note: actionNote || "Rejected from admin UI." }, "Return request rejected.")}
                        className="min-h-[88px] rounded-2xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "reject" ? "Rejecting..." : "Reject request"}
                      </button>
                    </div>
                    <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                      <Input label="Approved refund amount" value={approvedRefundAmount} onChange={setApprovedRefundAmount} />
                      <Input label="Reason for rejecting (the customer sees this)" value={rejectionReason} onChange={setRejectionReason} />
                    </div>
                    <div className="px-5 pb-5">
                      <Textarea label="Action note" value={actionNote} onChange={setActionNote} />
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Receive item</h2>
                      <p className="mt-1 text-sm text-zinc-400">Tick the box when the items are good enough to sell again. Their stock goes up by itself.</p>
                    </div>
                    <div className="grid gap-3 p-5 sm:grid-cols-2">
                      <Select label="Item condition" value={itemCondition} onChange={setItemCondition} options={itemConditionOptions} />
                      <label className="flex h-12 items-center gap-3 self-end rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300">
                        <input type="checkbox" checked={restockAllowed} onChange={(event) => setRestockAllowed(event.target.checked)} className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
                        Put the items back on sale
                      </label>
                    </div>
                    {request.restockedAt ? <p className="mx-5 mb-4 text-sm font-semibold text-emerald-300">These items are back on sale.</p> : null}
                    <button
                      type="button"
                      disabled={Boolean(runningAction)}
                      onClick={() =>
                        runAction("mark-received", { itemCondition, restockAllowed, adminNotes, note: actionNote || "Returned item received from admin UI." }, "Returned item marked received.")
                      }
                      className="mx-5 mb-5 h-11 w-[calc(100%-2.5rem)] rounded-xl border border-cyan-500/50 bg-cyan-500/10 px-5 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {runningAction === "mark-received" ? "Updating..." : "Mark item received"}
                    </button>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Refund processing</h2>
                      <p className="mt-1 text-sm text-zinc-400">Record the money you gave back. The order, its payment and its invoice are updated too.</p>
                    </div>
                    <div className="grid gap-3 p-5 sm:grid-cols-2">
                      <Input label="Refunded amount" value={refundedAmount} onChange={setRefundedAmount} />
                      <Input label="Refund reference" value={refundReference} onChange={setRefundReference} />
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(runningAction)}
                      onClick={() => {
                        try {
                          const amount = readPositiveAmount(refundedAmount, "Refunded amount");
                          void runAction("mark-refunded", { refundedAmount: amount, refundMethod: refundMethod || null, refundReference, adminNotes, note: actionNote || "Refund processed from admin UI." }, "Refund marked processed.");
                        } catch (amountError) {
                          setMessage("");
                          setError(amountError instanceof Error ? amountError.message : "Enter a valid refunded amount.");
                        }
                      }}
                      className="mx-5 mb-5 h-11 w-[calc(100%-2.5rem)] rounded-xl border border-violet-500/50 bg-violet-500/10 px-5 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {runningAction === "mark-refunded" ? "Processing..." : "Mark refund processed"}
                    </button>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-red-500/30 bg-red-950/20 shadow-2xl">
                    <div className="border-b border-red-500/20 px-5 py-5">
                      <h2 className="font-admin-heading text-xl font-semibold text-red-300">Delete</h2>
                      <p className="mt-1 text-sm leading-6 text-red-200/60">Pending, rejected, or cancelled requests can be deleted safely. Completed/refunded requests are protected by the API.</p>
                    </div>
                    <div className="p-5">
                      <button type="button" disabled={isDeleting} onClick={deleteRequest} className="h-11 w-full rounded-xl border border-red-500/50 bg-red-500/10 px-5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                        {isDeleting ? "Deleting..." : "Delete request"}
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

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 truncate text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {formatLabel(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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
