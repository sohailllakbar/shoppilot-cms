"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import type { Invoice, InvoiceDetailResponse } from "../types";

const formatDate = (value: string | null) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date) : "";
};
const paymentNames: Record<string, string> = { cod: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card", online: "Online payment", wallet: "Mobile wallet", cash: "Cash" };

/** What the customer reads first: is there still something to pay? */
const stampFor = (invoice: Invoice) => {
  if (["cancelled", "void"].includes(invoice.invoiceStatus)) return "Cancelled";
  if (invoice.invoiceStatus === "refunded") return "Refunded";
  return invoice.amountDue > 0 ? "" : "Paid";
};

function PrintInvoice() {
  const store = useStoreSettings();
  const { formatMoney } = useMoney();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id") ?? "";
    apiFetch<InvoiceDetailResponse>(`/api/invoices/${encodeURIComponent(id)}`)
      .then((response) => setInvoice(response.data?.invoice ?? null))
      .catch((cause) => setError(getApiErrorMessage(cause, "We could not load this invoice. Please try again.")));
  }, []);

  const taxLines = (invoice?.taxBreakdown ?? []) as Array<{ label: string; amount: number; included?: boolean }>;
  const money = (amount: number) => formatMoney(amount, invoice?.currency);
  const address = invoice?.shippingAddress ?? invoice?.billingAddress;
  const place = address ? [address.addressLine1, address.addressLine2, [address.city, address.postalCode].filter(Boolean).join(" "), address.province, address.country].filter(Boolean) : [];

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="border-b border-zinc-300 bg-zinc-100 print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-4">
          <Link href={invoice?.orderId ? `/orders/${invoice.orderId}` : "/invoices"} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-700 hover:text-black">← Back</Link>
          <h1 className="min-w-0 flex-1 text-lg font-semibold">Invoice</h1>
          <button type="button" disabled={!store || !invoice} onClick={() => window.print()} className="min-h-11 rounded-xl bg-black px-6 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:bg-zinc-400">Print or save as PDF</button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 text-sm leading-6 print:max-w-none print:p-0">
        {error ? <p role="alert" className="py-10 text-base font-semibold text-red-700">{error}</p> : null}
        {!error && (!invoice || !store) ? <p role="status" className="py-10 text-base">Loading the invoice...</p> : null}

        {invoice && store ? (
          <article>
            <header className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0">
                <p className="break-words text-xl font-bold leading-8">{store.storeName}</p>
                {[store.storeAddress, store.storePhone].filter(Boolean).map((line) => <p key={line} className="break-words">{line}</p>)}
              </div>
              <div className="sm:text-right">
                <p className="text-xl font-bold leading-8">Invoice {invoice.invoiceNumber}</p>
                <p>{formatDate(invoice.invoiceDate)}</p>
                {invoice.orderId ? <p>Order ORD-{invoice.orderId.slice(-6).toUpperCase()}</p> : null}
                {stampFor(invoice) ? <p className="mt-2 inline-block border-2 border-black px-3 py-0.5 font-bold uppercase">{stampFor(invoice)}</p> : null}
              </div>
            </header>

            <section className="mt-8">
              <h2 className="font-semibold">Invoice for</h2>
              <p className="break-words">{invoice.customerName}</p>
              {place.map((line) => <p key={line} className="whitespace-pre-wrap break-words">{line}</p>)}
              <p className="break-words">{invoice.customerPhone}</p>
              <p className="break-words">{invoice.customerEmail}</p>
            </section>

            <table className="mt-8 w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-black align-bottom">
                  <th className="py-2 pr-3 font-semibold">Item</th>
                  <th className="w-12 py-2 text-right font-semibold">Qty</th>
                  <th className="hidden w-28 py-2 text-right font-semibold sm:table-cell print:table-cell">Price</th>
                  <th className="w-28 py-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index} className="break-inside-avoid border-b border-zinc-300 align-top">
                    <td className="break-words py-2 pr-3">
                      {item.name}
                      {item.sku ? <span className="block text-xs text-zinc-600">{item.sku}</span> : null}
                    </td>
                    <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                    <td className="hidden py-2 text-right tabular-nums sm:table-cell print:table-cell">{money(item.unitPrice)}</td>
                    <td className="py-2 text-right tabular-nums">{money(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="ml-auto mt-4 max-w-xs break-inside-avoid space-y-1">
              <Row label="Subtotal" value={money(invoice.subtotal)} />
              {invoice.discountAmount > 0 ? <Row label="Discount" value={`-${money(invoice.discountAmount)}`} /> : null}
              <Row label="Delivery" value={invoice.shippingFee > 0 ? money(invoice.shippingFee) : "Free"} />
              {taxLines.map((line, index) => <Row key={index} label={line.included ? `Includes ${line.label}` : line.label} value={money(line.amount)} />)}
              {!taxLines.length && invoice.taxAmount > 0 ? <Row label="Tax" value={money(invoice.taxAmount)} /> : null}
              {invoice.serviceFee > 0 ? <Row label="Service fee" value={money(invoice.serviceFee)} /> : null}
              <Row label="Total" value={money(invoice.grandTotal)} strong />
              {invoice.amountPaid > 0 && invoice.amountPaid !== invoice.grandTotal ? <Row label="Paid" value={money(invoice.amountPaid)} /> : null}
              {invoice.amountDue > 0 && !stampFor(invoice) ? <Row label="Still to pay" value={money(invoice.amountDue)} strong /> : null}
            </dl>

            {invoice.paymentMethod ? <p className="mt-8">Payment: {paymentNames[invoice.paymentMethod] ?? "Other"}</p> : null}
            {invoice.notes ? <p className="mt-4 whitespace-pre-wrap break-words">{invoice.notes}</p> : null}
            {invoice.termsAndConditions ? <p className="mt-4 whitespace-pre-wrap break-words text-xs leading-5">{invoice.termsAndConditions}</p> : null}
          </article>
        ) : null}
      </div>
    </main>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "border-t border-black pt-1 text-base font-bold" : ""}`}>
      <dt className="min-w-0 break-words">{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}

export default function PrintInvoicePage() {
  return (
    <AuthGuard>
      <PrintInvoice />
    </AuthGuard>
  );
}
