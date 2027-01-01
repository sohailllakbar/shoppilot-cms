"use client";

import { discountLinesOf, say } from "@shoppilot/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead, primaryButton } from "../../components/listParts";
import { NotesBox } from "../../components/NotesBox";
import { Area, Input, RowButton } from "../../components/simpleForm";
import { addressOf } from "../../customers/customerText";
import { ListRow, Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { refreshData, useData } from "../../lib/useData";
import { useLeaveWarning } from "../../lib/useLeaveWarning";
import { useMoney } from "../../lib/useMoney";
import { when } from "../../orders/steps";
import { chargesOf, invoiceState, isGone } from "../invoiceText";
import type { Invoice, InvoiceDetailResponse } from "../types";

export default function InvoicePage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <InvoiceDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

type Send = (path: string, change: object, done: string) => Promise<boolean>;

function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayChange = tier === "owner" || tier === "manager";
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, mutate } = useData<InvoiceDetailResponse>(`/api/invoices/${id}`);
  const invoice = data?.invoice._id === id ? data.invoice : null;
  const money = (amount: number) => formatMoney(amount, invoice?.currency);

  const send: Send = async (path, change, done) => {
    setIsBusy(true);
    try {
      const { data: saved } = await apiFetch<InvoiceDetailResponse>(`/api/invoices/${id}${path}`, { method: "PATCH", body: JSON.stringify(change) });
      if (saved) void mutate(saved, { revalidate: false });
      void refreshData("/api/invoices?");
      toast.success(done);
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const cancel = async () => {
    if (await ask({ title: "Cancel this invoice?", text: say("It gets the word “Cancelled”, and you can make a new one on the page of the order. The order itself does not change."), yes: "Cancel invoice", no: "Keep it", danger: true })) await send("/cancel", { cancellationReason: say("Cancelled in the admin.") }, say("The invoice is cancelled."));
  };

  const remove = async () => {
    if (!(await ask({ title: "Delete this invoice?", text: "You cannot undo this. The order it belongs to stays.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/invoices/${id}`, { method: "DELETE" });
      void refreshData("/api/invoices?");
      toast.success("The invoice was deleted.");
      router.replace("/invoices");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The invoice could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  const state = invoice ? invoiceState(invoice) : null;

  return (
    <ListPage>
      <PageHead title={invoice?.invoiceNumber ?? "Invoice"} back={["All invoices", "/invoices"]} action={invoice ? <Link href={`/invoices/print?id=${invoice._id}`} className={primaryButton}>Print or save as PDF</Link> : undefined}>
        {invoice ? `${invoice.customerName} · ${when(invoice.invoiceDate)}` : null}
      </PageHead>

      <ListState error={error} problem="This invoice could not load. Please try again." onRetry={() => void mutate()} isLoading={!invoice} isEmpty={false} empty={null}>
        {invoice && state ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <Panel title="What is on it" action={<span className={`text-base font-semibold ${state.tone}`}>{state.text}</span>}>
                <ul className="divide-y divide-zinc-800">
                  {invoice.items.map((item, index) => <ListRow key={`${item.sku}-${index}`} title={item.name} text={`${item.quantity} × ${money(item.unitPrice)}`} end={money(item.total)} />)}
                </ul>
                <dl className="space-y-1.5 border-t border-zinc-800 p-4 text-sm leading-6 text-zinc-400 sm:p-5">
                  {discountLinesOf({ discount: invoice.discountAmount, discountLines: invoice.discountLines }).map((line) => <Sum key={line.label} label={line.label} value={`− ${money(line.amount)}`} />)}
                  <Sum label="Delivery" value={invoice.shippingFee > 0 ? money(invoice.shippingFee) : "Free"} />
                  {chargesOf(invoice).map((line) => <Sum key={line.label} label={line.label} value={money(line.amount)} />)}
                  <div className="flex justify-between gap-3 pt-2 text-base font-semibold text-strong"><dt>Total</dt><dd>{money(invoice.grandTotal)}</dd></div>
                  {invoice.amountPaid > 0 && invoice.amountDue > 0 && !isGone(invoice) ? <Sum label="Still to pay" value={money(invoice.amountDue)} /> : null}
                </dl>
              </Panel>
              {mayChange && !isGone(invoice) ? <Words key={invoice._id} invoice={invoice} isBusy={isBusy} onSend={send} /> : null}
            </div>

            <div className="min-w-0 space-y-6">
              <Panel title="It belongs to">
                <ul className="divide-y divide-zinc-800">
                  {invoice.orderId ? <ListRow href={`/orders/${invoice.orderId}`} title="The order" text="Write down there when the money comes. The invoice follows." end="See it" /> : null}
                  <ListRow href={addressOf(invoice) || undefined} title={invoice.customerName} text={invoice.customerEmail || invoice.customerPhone} end={addressOf(invoice) ? "See more" : null} />
                </ul>
              </Panel>
              {mayChange ? <NotesBox key={invoice._id} value={invoice.internalNotes} placeholder="Sent again on Monday." isBusy={isBusy} onSave={(internalNotes) => send("", { internalNotes }, "Saved.")} /> : null}
              {mayChange && invoice.paymentStatus !== "paid" ? (
                <div className="flex justify-end">
                  {isGone(invoice) ? <RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this invoice</RowButton> : <RowButton danger disabled={isBusy} onClick={() => void cancel()}>Cancel this invoice</RowButton>}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}

const Sum = ({ label, value }: { label: string; value: string }) => <div className="flex justify-between gap-3"><dt>{label}</dt><dd className="text-zinc-200">{value}</dd></div>;

/** The words on the paper: whose name it carries, and what else the customer reads. */
function Words({ invoice, isBusy, onSend }: { invoice: Invoice; isBusy: boolean; onSend: Send }) {
  const start = { customerName: invoice.customerName, customerEmail: invoice.customerEmail, customerPhone: invoice.customerPhone, notes: invoice.notes, termsAndConditions: invoice.termsAndConditions };
  const [form, setForm] = useState(start);
  const isChanged = Object.entries(form).some(([field, value]) => value.trim() !== start[field as keyof typeof start]);
  const set = (field: keyof typeof start) => (value: string) => setForm((last) => ({ ...last, [field]: value }));
  useLeaveWarning(isChanged);
  return (
    <details className="group rounded-3xl border border-zinc-800 bg-zinc-950">
      <summary className="flex min-h-14 cursor-pointer items-center px-4 text-lg font-semibold text-strong sm:px-6">Change the words on it</summary>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onSend("", form, "Saved.");
        }}
        className="space-y-5 px-4 pb-6 pt-2 sm:px-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Invoice for" hint="A person or a company." value={form.customerName} onChange={set("customerName")} />
          <Input label="Phone" value={form.customerPhone} onChange={set("customerPhone")} />
        </div>
        <Input label="Email" type="email" value={form.customerEmail} onChange={set("customerEmail")} />
        <Area label="Note for the customer" placeholder="Thank you for your order!" value={form.notes} onChange={set("notes")} />
        <Area label="Small print" hint="For example your tax number, or how long they can return it." value={form.termsAndConditions} onChange={set("termsAndConditions")} />
        <button type="submit" disabled={isBusy || !isChanged || form.customerName.trim().length < 2} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 sm:w-auto">Save</button>
      </form>
    </details>
  );
}
