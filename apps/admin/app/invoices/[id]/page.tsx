"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { Invoice, InvoiceActionResponse, InvoiceDetailResponse, InvoiceStatus } from "../types";
import { ask } from "../../components/AskWindow";

const statusStyles: Record<string, string> = {
  draft: "border-zinc-600 bg-zinc-800 text-zinc-300",
  issued: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  sent: "border-indigo-500/50 bg-indigo-500/10 text-indigo-300",
  paid: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
  partially_paid: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  overdue: "border-red-500/50 bg-red-500/10 text-red-300",
  cancelled: "border-rose-500/50 bg-rose-500/10 text-rose-300",
  refunded: "border-violet-500/50 bg-violet-500/10 text-violet-300",
  void: "border-zinc-600 bg-zinc-800 text-zinc-300",
  unpaid: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  pending: "border-blue-500/50 bg-blue-500/10 text-blue-300",
  failed: "border-red-500/50 bg-red-500/10 text-red-300"
};

const fallbackBadgeStyle = "border-zinc-700 bg-zinc-800 text-zinc-300";
const invoiceStatusOptions: InvoiceStatus[] = ["draft", "issued", "sent", "paid", "partially_paid", "overdue", "cancelled", "refunded", "void"];
const paymentMethodOptions = ["cod", "online", "card", "bank_transfer", "wallet", "cash", "other"];

const formatLabel = (value: string) => value.replaceAll("_", " ");
const dateInputValue = (value: string | null) => (value ? value.slice(0, 10) : "");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;
const readPositiveAmount = (value: string, label: string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error(`${label} must be a positive number.`);
  return amount;
};

export default function InvoiceDetailPage() {
  const { formatMoney } = useMoney();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const invoiceId = params.id;
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [notes, setNotes] = useState("");
  const [termsAndConditions, setTermsAndConditions] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfPublicId, setPdfPublicId] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState<InvoiceStatus>("sent");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [cancelReason, setCancelReason] = useState("Customer cancelled the invoice.");
  const [actionNote, setActionNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [runningAction, setRunningAction] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const syncForm = (loadedInvoice: Invoice | null) => {
    setInvoice(loadedInvoice);
    setCustomerName(loadedInvoice?.customerName ?? "");
    setCustomerEmail(loadedInvoice?.customerEmail ?? "");
    setCustomerPhone(loadedInvoice?.customerPhone ?? "");
    setDueDate(dateInputValue(loadedInvoice?.dueDate ?? null));
    setPaymentReference(loadedInvoice?.paymentReference ?? "");
    setNotes(loadedInvoice?.notes ?? "");
    setTermsAndConditions(loadedInvoice?.termsAndConditions ?? "");
    setInternalNotes(loadedInvoice?.internalNotes ?? "");
    setPdfUrl(loadedInvoice?.pdfUrl ?? "");
    setPdfPublicId(loadedInvoice?.pdfPublicId ?? "");
    setInvoiceStatus(loadedInvoice?.invoiceStatus ?? "sent");
    setPaymentAmount(loadedInvoice ? String(Math.max(0, loadedInvoice.amountDue)) : "");
    setPaymentMethod(loadedInvoice?.paymentMethod ?? "cod");
    setCancelReason(loadedInvoice?.cancellationReason || "Customer cancelled the invoice.");
  };

  const loadInvoice = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<InvoiceDetailResponse>(`/api/invoices/${invoiceId}`);
      syncForm(response.data?.invoice ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load invoice");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadInvoice();
  }, [invoiceId]);

  const saveInvoice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<InvoiceDetailResponse>(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          dueDate: dueDate || null,
          paymentReference,
          notes,
          termsAndConditions,
          internalNotes,
          pdfUrl,
          pdfPublicId
        })
      });
      syncForm(response.data?.invoice ?? null);
      setMessage("Invoice details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update invoice");
    } finally {
      setIsSaving(false);
    }
  };

  const runAction = async (path: string, body: Record<string, unknown>, successMessage: string) => {
    setMessage("");
    setError("");
    setRunningAction(path);
    try {
      const response = await apiFetch<InvoiceActionResponse>(`/api/invoices/${invoiceId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      syncForm(response.data?.invoice ?? null);
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update invoice");
    } finally {
      setRunningAction("");
    }
  };

  const deleteInvoice = async () => {
    if (!(await ask({ title: "Delete this invoice?", text: "You cannot undo this. The order it belongs to stays.", yes: "Delete", danger: true }))) return;

    setMessage("");
    setError("");
    setIsDeleting(true);
    try {
      await apiFetch(`/api/invoices/${invoiceId}`, { method: "DELETE" });
      router.replace("/invoices");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete invoice");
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
                <Link href="/invoices" className="text-sm font-semibold text-zinc-500 transition hover:text-emerald-400">
                  Back to invoices
                </Link>
                <p className="font-admin-mono mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Finance / Invoice Detail</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{invoice?.invoiceNumber ?? "Invoice detail"}</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">{invoice?.customerEmail ?? "Loading invoice record..."}</p>
              </div>
              {invoice ? (
                <div className="flex flex-wrap gap-3 sm:justify-end">
                  <Link href={`/invoices/print?id=${invoice._id}`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Print</Link>
                  <span className={`inline-flex h-11 items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(invoice.invoiceStatus)}`}>
                    {formatLabel(invoice.invoiceStatus)}
                  </span>
                  <span className={`inline-flex h-11 items-center justify-center rounded-xl border px-4 text-xs font-semibold uppercase tracking-wide ${badgeClass(invoice.paymentStatus)}`}>
                    {formatLabel(invoice.paymentStatus)}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {isLoading ? <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-center text-sm font-semibold text-zinc-400 shadow-xl">Loading invoice...</div> : null}
          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}
          {message ? <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-sm font-semibold text-emerald-400">{message}</div> : null}

          {invoice ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Grand total" value={formatMoney(invoice.grandTotal, invoice.currency)} />
                <InfoCard label="Paid" value={formatMoney(invoice.amountPaid, invoice.currency)} />
                <InfoCard label="Due" value={formatMoney(invoice.amountDue, invoice.currency)} />
                <InfoCard label="Items" value={String(invoice.items.length)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <form className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl" onSubmit={saveInvoice}>
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Invoice details</h2>
                      <p className="mt-1 text-sm text-zinc-400">Update customer, payment reference, and PDF metadata.</p>
                    </div>
                    <div className="space-y-5 p-5 sm:p-6">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label="Customer name" value={customerName} onChange={setCustomerName} />
                        <Input label="Customer email" value={customerEmail} onChange={setCustomerEmail} />
                        <Input label="Customer phone" value={customerPhone} onChange={setCustomerPhone} />
                        <Input label="Due date" value={dueDate} onChange={setDueDate} type="date" />
                        <Input label="Payment reference" value={paymentReference} onChange={setPaymentReference} />
                        <Input label="PDF public ID" value={pdfPublicId} onChange={setPdfPublicId} />
                      </div>
                      <Input label="PDF URL" value={pdfUrl} onChange={setPdfUrl} />
                      <Textarea label="Customer notes" value={notes} onChange={setNotes} />
                      <Textarea label="Terms and conditions" value={termsAndConditions} onChange={setTermsAndConditions} />
                      <Textarea label="Internal notes" value={internalNotes} onChange={setInternalNotes} />
                      <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-zinc-500">Save invoice content without changing lifecycle status.</p>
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
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Invoice items</h2>
                      <p className="mt-1 text-sm text-zinc-400">Line items included in this invoice.</p>
                    </div>
                    <div className="divide-y divide-zinc-800">
                      {invoice.items.map((item, index) => (
                        <div key={`${item.sku}-${index}`} className="p-5">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <p className="font-semibold text-white">{item.name}</p>
                              <p className="mt-1 text-sm text-zinc-500">{item.sku || "No SKU"} - Qty {item.quantity} - {formatMoney(item.unitPrice, invoice.currency)} each</p>
                            </div>
                            <p className="font-admin-mono font-semibold text-white">{formatMoney(item.total, invoice.currency)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Lifecycle actions</h2>
                      <p className="mt-1 text-sm text-zinc-400">Update status, record payments, or cancel this invoice.</p>
                    </div>
                    <div className="grid gap-3 p-5 sm:grid-cols-2">
                      <Select label="Invoice status" value={invoiceStatus} onChange={(value) => setInvoiceStatus(value as InvoiceStatus)} options={invoiceStatusOptions} />
                      <Select label="Payment method" value={paymentMethod} onChange={setPaymentMethod} options={paymentMethodOptions} />
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("status", { invoiceStatus, reason: "Manual admin status update", note: actionNote }, "Invoice status updated.")}
                        className="min-h-[88px] rounded-2xl border border-blue-500/50 bg-blue-500/10 px-4 py-3 text-left text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "status" ? "Updating..." : "Update status"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            const amountPaid = readPositiveAmount(paymentAmount, "Payment amount");
                            void runAction("mark-paid", { amountPaid, paymentMethod, paymentReference, note: actionNote || "Payment recorded from admin UI." }, "Invoice payment recorded.");
                          } catch (paymentError) {
                            setMessage("");
                            setError(paymentError instanceof Error ? paymentError.message : "Enter a valid payment amount.");
                          }
                        }}
                        className="min-h-[88px] rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-left text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "mark-paid" ? "Recording..." : "Mark paid"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("mark-unpaid", { reason: "Payment reset by admin", note: actionNote || "Marked unpaid from admin UI." }, "Invoice marked unpaid.")}
                        className="min-h-[88px] rounded-2xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-left text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "mark-unpaid" ? "Updating..." : "Mark unpaid"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("cancel", { cancellationReason: cancelReason, note: actionNote || "Cancelled from admin UI." }, "Invoice cancelled.")}
                        className="min-h-[88px] rounded-2xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "cancel" ? "Cancelling..." : "Cancel invoice"}
                      </button>
                    </div>
                    <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                      <Input label="Payment amount" value={paymentAmount} onChange={setPaymentAmount} />
                      <Input label="Cancellation reason" value={cancelReason} onChange={setCancelReason} />
                    </div>
                    <div className="px-5 pb-5">
                      <Textarea label="Action note" value={actionNote} onChange={setActionNote} />
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Amount snapshot</h2>
                      <p className="mt-1 text-sm text-zinc-400">Invoice totals and outstanding balance.</p>
                    </div>
                    <div className="space-y-3 p-5 text-sm">
                      <AmountRow label="Subtotal" value={formatMoney(invoice.subtotal, invoice.currency)} />
                      <AmountRow label="Discount" value={formatMoney(invoice.discountAmount, invoice.currency)} />
                      <AmountRow label="Shipping" value={formatMoney(invoice.shippingFee, invoice.currency)} />
                      <AmountRow label="Tax" value={formatMoney(invoice.taxAmount, invoice.currency)} />
                      <AmountRow label="Service fee" value={formatMoney(invoice.serviceFee, invoice.currency)} />
                      <AmountRow label="Other fees" value={formatMoney(invoice.totalFees, invoice.currency)} />
                      <div className="border-t border-zinc-800 pt-3">
                        <AmountRow label="Grand total" value={formatMoney(invoice.grandTotal, invoice.currency)} strong />
                        <AmountRow label="Amount due" value={formatMoney(invoice.amountDue, invoice.currency)} strong />
                      </div>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-red-500/30 bg-red-950/20 shadow-2xl">
                    <div className="border-b border-red-500/20 px-5 py-5">
                      <h2 className="font-admin-heading text-xl font-semibold text-red-300">Delete</h2>
                      <p className="mt-1 text-sm leading-6 text-red-200/60">Paid invoices cannot be deleted by default. Issued or sent invoices should be cancelled before deletion.</p>
                    </div>
                    <div className="p-5">
                      <button type="button" disabled={isDeleting} onClick={deleteInvoice} className="h-11 w-full rounded-xl border border-red-500/50 bg-red-500/10 px-5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                        {isDeleting ? "Deleting..." : "Delete invoice"}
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

function AmountRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={strong ? "font-semibold text-white" : "text-zinc-500"}>{label}</span>
      <span className={strong ? "font-admin-mono font-semibold text-white" : "font-admin-mono font-medium text-zinc-300"}>{value}</span>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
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
