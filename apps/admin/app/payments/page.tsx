"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../components/listParts";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { when } from "../orders/steps";
import { methodText, paymentState } from "./paymentText";
import type { PaymentFolder, PaymentListResponse, PaymentTransaction } from "./types";

type Shown = PaymentFolder | "all";

const nothing: Record<Shown, string> = {
  all: "No payments yet. When you write down on an order that the money came, it shows here.",
  check: "Nothing to check.",
  received: "No money received yet.",
  returned: "You gave no money back.",
  failed: "No payment failed."
};

export default function PaymentsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Payments />
      </AdminLayout>
    </AuthGuard>
  );
}

function Payments() {
  const [folder, setFolder] = useState<Shown>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<PaymentListResponse>(`/api/payments?${new URLSearchParams({ page: String(page), limit: "20", ...(folder === "all" ? {} : { folder }), ...(search ? { search } : {}) })}`, 60);
  const { folders, payments = [] } = data ?? {};

  return (
    <ListPage>
      <PageHead title="Payments">Money that came in for your orders, and money you gave back.</PageHead>

      <div className="space-y-3">
        <Tabs<Shown>
          label="Which payments"
          value={folder}
          onChange={(next) => {
            setFolder(next);
            setPage(1);
          }}
          tabs={[["all", "All"], ["check", "To check", folders?.check], ["received", "Received", folders?.received], ["returned", "Given back", folders?.returned], ["failed", "Failed", folders?.failed]]}
        />
        <SearchBox
          label="Find a payment"
          placeholder="Name, phone, email or number"
          onSearch={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
      </div>

      <ListState error={error} problem="Your payments could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!payments.length} empty={search ? `Nothing found for “${search}”.` : nothing[folder]}>
        <ul className={listFrame}>{payments.map((payment) => <PaymentRow key={payment._id} payment={payment} />)}</ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function PaymentRow({ payment }: { payment: PaymentTransaction }) {
  const { formatMoney } = useMoney();
  const state = paymentState[payment.paymentStatus];
  return (
    <li>
      <Link href={`/payments/${payment._id}`} className="flex items-start justify-between gap-4 p-4 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:p-5">
        <span className="min-w-0">
          <span className="block break-words font-semibold leading-6 text-strong">{payment.customerName || payment.customerEmail}</span>
          <span className="mt-0.5 block text-sm leading-6 text-zinc-400">{when(payment.transactionDate)} · {methodText[payment.paymentMethod] ?? "Another way"}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold leading-6 text-strong">{formatMoney(payment.amount, payment.currency)}</span>
          <span className={`mt-0.5 block text-sm font-semibold leading-6 ${state.tone}`}>{state.text}</span>
        </span>
      </Link>
    </li>
  );
}
