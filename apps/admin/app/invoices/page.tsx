"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../components/listParts";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { when } from "../orders/steps";
import { invoiceState } from "./invoiceText";
import type { Invoice, InvoiceFolder, InvoiceListResponse } from "./types";

type Shown = InvoiceFolder | "all";

const nothing: Record<Shown, string> = {
  all: "No invoices yet. Open an order and press “Invoice” to make one.",
  unpaid: "Every invoice is paid.",
  paid: "No invoice is paid yet.",
  get cancelled() { return say("No cancelled invoices."); }
};

export default function InvoicesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Invoices />
      </AdminLayout>
    </AuthGuard>
  );
}

function Invoices() {
  const [folder, setFolder] = useState<Shown>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<InvoiceListResponse>(`/api/invoices?${new URLSearchParams({ page: String(page), limit: "20", ...(folder === "all" ? {} : { folder }), ...(search ? { search } : {}) })}`);
  const { folders, invoices = [] } = data ?? {};

  return (
    <ListPage>
      <PageHead title="Invoices">The papers for your customers. You make one on the page of an order.</PageHead>

      <div className="space-y-3">
        <Tabs<Shown>
          label="Which invoices"
          value={folder}
          onChange={(next) => {
            setFolder(next);
            setPage(1);
          }}
          tabs={[["all", "All"], ["unpaid", "Not paid yet", folders?.unpaid], ["paid", "Paid", folders?.paid], ["cancelled", say("Cancelled"), folders?.cancelled]]}
        />
        <SearchBox
          label="Find an invoice"
          placeholder="Name, phone, email or number"
          onSearch={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
      </div>

      <ListState error={error} problem="Your invoices could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!invoices.length} empty={search ? `Nothing found for “${search}”.` : nothing[folder]}>
        <ul className={listFrame}>{invoices.map((invoice) => <InvoiceRow key={invoice._id} invoice={invoice} />)}</ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function InvoiceRow({ invoice }: { invoice: Invoice }) {
  const { formatMoney } = useMoney();
  const state = invoiceState(invoice);
  return (
    <li>
      <Link href={`/invoices/${invoice._id}`} className="flex items-start justify-between gap-4 p-4 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:p-5">
        <span className="min-w-0">
          <span className="block break-words font-semibold leading-6 text-strong">{invoice.customerName}</span>
          <span className="mt-0.5 block text-sm leading-6 text-zinc-400">{invoice.invoiceNumber} · {when(invoice.invoiceDate)}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold leading-6 text-strong">{formatMoney(invoice.grandTotal, invoice.currency)}</span>
          <span className={`mt-0.5 block text-sm font-semibold leading-6 ${state.tone}`}>{state.text}</span>
        </span>
      </Link>
    </li>
  );
}
