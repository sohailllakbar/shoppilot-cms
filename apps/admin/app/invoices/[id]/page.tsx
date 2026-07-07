"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { Invoice, InvoiceActionResponse, InvoiceDetailResponse, InvoiceStatus } from "../types";

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  issued: "bg-blue-50 text-blue-700 ring-blue-200",
  sent: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  partially_paid: "bg-amber-50 text-amber-700 ring-amber-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  refunded: "bg-violet-50 text-violet-700 ring-violet-200",
  void: "bg-slate-100 text-slate-700 ring-slate-200",
  unpaid: "bg-amber-50 text-amber-700 ring-amber-200",
  pending: "bg-blue-50 text-blue-700 ring-blue-200",
  failed: "bg-red-50 text-red-700 ring-red-200"
};

const fallbackBadgeStyle = "bg-slate-100 text-slate-700 ring-slate-200";
const invoiceStatusOptions: InvoiceStatus[] = ["draft", "issued", "sent", "paid", "partially_paid", "overdue", "cancelled", "refunded", "void"];
const paymentMethodOptions = ["cod", "online", "card", "bank_transfer", "wallet", "cash", "other"];

const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const dateInputValue = (value: string | null) => (value ? value.slice(0, 10) : "");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;
const readPositiveAmount = (value: string, label: string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error(`${label} must be a positive number.`);
  return amount;
};

export default function InvoiceDetailPage() {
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
    const confirmed = window.confirm("Delete this invoice? This action cannot be undone.");
    if (!confirmed) return;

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
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/invoices" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to invoices
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{invoice?.invoiceNumber ?? "Invoice detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{invoice?.customerEmail ?? "Loading invoice record..."}</p>
            </div>
            {invoice ? (
              <div className="flex flex-wrap gap-2">
                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ${badgeClass(invoice.invoiceStatus)}`}>
                  {formatLabel(invoice.invoiceStatus)}
                </span>
                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ${badgeClass(invoice.paymentStatus)}`}>
                  {formatLabel(invoice.paymentStatus)}
                </span>
              </div>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading invoice...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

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
                  <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveInvoice}>
                    <h2 className="text-lg font-semibold text-slate-950">Invoice details</h2>
                    <div className="mt-5 space-y-4">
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
                    <h2 className="text-lg font-semibold text-slate-950">Invoice items</h2>
                    <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {invoice.items.map((item, index) => (
                        <div key={`${item.sku}-${index}`} className="p-4">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="font-semibold text-slate-950">{item.name}</p>
                              <p className="mt-1 text-sm text-slate-500">{item.sku || "No SKU"} - Qty {item.quantity} - {formatMoney(item.unitPrice, invoice.currency)} each</p>
                            </div>
                            <p className="font-semibold text-slate-950">{formatMoney(item.total, invoice.currency)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Lifecycle actions</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Select label="Invoice status" value={invoiceStatus} onChange={(value) => setInvoiceStatus(value as InvoiceStatus)} options={invoiceStatusOptions} />
                      <Select label="Payment method" value={paymentMethod} onChange={setPaymentMethod} options={paymentMethodOptions} />
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("status", { invoiceStatus, reason: "Manual admin status update", note: actionNote }, "Invoice status updated.")}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "mark-paid" ? "Recording..." : "Mark paid"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("mark-unpaid", { reason: "Payment reset by admin", note: actionNote || "Marked unpaid from admin UI." }, "Invoice marked unpaid.")}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-700 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "mark-unpaid" ? "Updating..." : "Mark unpaid"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => runAction("cancel", { cancellationReason: cancelReason, note: actionNote || "Cancelled from admin UI." }, "Invoice cancelled.")}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "cancel" ? "Cancelling..." : "Cancel invoice"}
                      </button>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Input label="Payment amount" value={paymentAmount} onChange={setPaymentAmount} />
                      <Input label="Cancellation reason" value={cancelReason} onChange={setCancelReason} />
                    </div>
                    <div className="mt-4">
                      <Textarea label="Action note" value={actionNote} onChange={setActionNote} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Amount snapshot</h2>
                    <div className="mt-4 space-y-3 text-sm">
                      <AmountRow label="Subtotal" value={formatMoney(invoice.subtotal, invoice.currency)} />
                      <AmountRow label="Discount" value={formatMoney(invoice.discountAmount, invoice.currency)} />
                      <AmountRow label="Shipping" value={formatMoney(invoice.shippingFee, invoice.currency)} />
                      <AmountRow label="Tax" value={formatMoney(invoice.taxAmount, invoice.currency)} />
                      <AmountRow label="Service fee" value={formatMoney(invoice.serviceFee, invoice.currency)} />
                      <AmountRow label="Other fees" value={formatMoney(invoice.totalFees, invoice.currency)} />
                      <div className="border-t border-slate-200 pt-3">
                        <AmountRow label="Grand total" value={formatMoney(invoice.grandTotal, invoice.currency)} strong />
                        <AmountRow label="Amount due" value={formatMoney(invoice.amountDue, invoice.currency)} strong />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">Paid invoices cannot be deleted by default. Issued or sent invoices should be cancelled before deletion.</p>
                    <button type="button" disabled={isDeleting} onClick={deleteInvoice} className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">
                      {isDeleting ? "Deleting..." : "Delete invoice"}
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

function AmountRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={strong ? "font-semibold text-slate-950" : "text-slate-500"}>{label}</span>
      <span className={strong ? "font-semibold text-slate-950" : "font-medium text-slate-700"}>{value}</span>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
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
