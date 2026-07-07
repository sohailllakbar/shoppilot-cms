"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { ReturnRequest, ReturnRequestActionResponse, ReturnRequestDetailResponse, ReturnRequestStatus } from "../types";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  under_review: "bg-blue-50 text-blue-700 ring-blue-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  item_received: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  refund_processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  refunded: "bg-violet-50 text-violet-700 ring-violet-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  closed: "bg-slate-100 text-slate-700 ring-slate-200"
};

const fallbackBadgeStyle = "bg-slate-100 text-slate-700 ring-slate-200";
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

const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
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
  const [rejectionReason, setRejectionReason] = useState("Request rejected after admin review.");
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
    const confirmed = window.confirm("Delete this return/refund request? This action cannot be undone.");
    if (!confirmed) return;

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
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/returns" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to returns
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{request?.requestNumber ?? "Return request detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{request?.customerEmail ?? "Loading return/refund request..."}</p>
            </div>
            {request ? (
              <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ${badgeClass(request.requestStatus)}`}>
                {formatLabel(request.requestStatus)}
              </span>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading return request...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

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
                  <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveRequest}>
                    <h2 className="text-lg font-semibold text-slate-950">Request details</h2>
                    <div className="mt-5 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label="Customer phone" value={customerPhone} onChange={setCustomerPhone} />
                        <Select label="Refund method" value={refundMethod} onChange={setRefundMethod} options={refundMethodOptions} />
                      </div>
                      <Textarea label="Reason details" value={reasonDetails} onChange={setReasonDetails} />
                      <Textarea label="Customer notes" value={customerNotes} onChange={setCustomerNotes} />
                      <Textarea label="Admin notes" value={adminNotes} onChange={setAdminNotes} />
                    </div>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="mt-5 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                    >
                      {isSaving ? "Saving..." : "Save details"}
                    </button>
                  </form>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Returned items</h2>
                    <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {request.items.map((item, index) => (
                        <div key={`${item.sku}-${index}`} className="p-4">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="font-semibold text-slate-950">{item.name}</p>
                              <p className="mt-1 text-sm text-slate-500">{item.sku || "No SKU"} - Qty {item.quantity} - {formatLabel(item.condition)}</p>
                            </div>
                            <p className="font-semibold text-slate-950">{formatMoney(item.requestedRefundAmount || item.total, request.currency)}</p>
                          </div>
                          {item.reason ? <p className="mt-3 text-sm leading-6 text-slate-500">{item.reason}</p> : null}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Lifecycle actions</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Select label="Manual status" value={requestStatus} onChange={(value) => setRequestStatus(value as ReturnRequestStatus)} options={requestStatusOptions} />
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("status", { requestStatus, reason: "Manual admin status update", note: actionNote }, "Return request status updated.")}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "approve" ? "Approving..." : "Approve request"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("reject", { rejectionReason, adminNotes, note: actionNote || "Rejected from admin UI." }, "Return request rejected.")}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "reject" ? "Rejecting..." : "Reject request"}
                      </button>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Input label="Approved refund amount" value={approvedRefundAmount} onChange={setApprovedRefundAmount} />
                      <Input label="Rejection reason" value={rejectionReason} onChange={setRejectionReason} />
                    </div>
                    <div className="mt-4">
                      <Textarea label="Action note" value={actionNote} onChange={setActionNote} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Receive item</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Select label="Item condition" value={itemCondition} onChange={setItemCondition} options={itemConditionOptions} />
                      <label className="flex h-10 items-center gap-2 self-end rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                        <input type="checkbox" checked={restockAllowed} onChange={(event) => setRestockAllowed(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                        Restock allowed
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(runningAction)}
                      onClick={() =>
                        runAction("mark-received", { itemCondition, restockAllowed, adminNotes, note: actionNote || "Returned item received from admin UI." }, "Returned item marked received.")
                      }
                      className="mt-4 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm font-semibold text-cyan-700 hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {runningAction === "mark-received" ? "Updating..." : "Mark item received"}
                    </button>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Refund processing</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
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
                      className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {runningAction === "mark-refunded" ? "Processing..." : "Mark refund processed"}
                    </button>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">Pending, rejected, or cancelled requests can be deleted safely. Completed/refunded requests are protected by the API.</p>
                    <button type="button" disabled={isDeleting} onClick={deleteRequest} className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">
                      {isDeleting ? "Deleting..." : "Delete request"}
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
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}
