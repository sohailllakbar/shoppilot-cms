"use client";

import { whatsappLink, say } from "@shoppilot/shared";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../components/listParts";
import { useData } from "../lib/useData";
import { writingTo } from "../lib/shopperWords";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { when } from "../orders/steps";
import { customerAddress, greeting, ordersText } from "./customerText";
import type { Customer, CustomerListResponse } from "./types";

type Show = "all" | "again" | "none";
const nothing: Record<Show, string> = {
  all: "Everybody who buys from you comes here by themselves.",
  get again() { return say("Nobody has bought twice yet. A message after the parcel arrives often helps."); },
  none: "Everybody with an account has bought something."
};

export default function CustomersPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Customers />
      </AdminLayout>
    </AuthGuard>
  );
}

function Customers() {
  const [show, setShow] = useState<Show>("all");
  const [sort, setSort] = useState("recent");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<CustomerListResponse>(`/api/customers?${new URLSearchParams({ page: String(page), limit: "20", show, sort, ...(search ? { search } : {}) })}`);
  const { counts, customers = [] } = data ?? {};

  return (
    <ListPage>
      <PageHead title="Customers">Everybody who bought from you, with or without an account.</PageHead>

      <div className="space-y-3">
        <Tabs<Show>
          label="Which customers"
          value={show}
          onChange={(next) => {
            setShow(next);
            setPage(1);
          }}
          tabs={[["all", "Everybody", counts?.all], ["again", "Bought again", counts?.again], ["none", "Nothing bought yet", counts?.none]]}
        />
        <div className="flex gap-2 sm:gap-3">
          <SearchBox
            label="Find a customer"
            placeholder="Name, phone, email or tag"
            onSearch={(next) => {
              setSearch(next);
              setPage(1);
            }}
          />
          <select
            aria-label="Who comes first"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="h-12 w-32 shrink-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:w-52"
          >
            <option value="recent">Newest first</option>
            <option value="spent">Spent the most</option>
            <option value="orders">Most orders</option>
            <option value="name">By name</option>
          </select>
        </div>
      </div>

      <ListState error={error} problem="Your customers could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!customers.length} empty={search ? `Nobody found for “${search}”.` : nothing[show]}>
        <div className={listFrame}>
          <ul className="divide-y divide-zinc-800">{customers.map((customer) => <CustomerRow key={customer.key} customer={customer} />)}</ul>
        </div>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function CustomerRow({ customer }: { customer: Customer }) {
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const whatsapp = store ? whatsappLink(customer.phone, { currency: store.currency, text: greeting(customer.name, store.storeName, writingTo(store).language) }) : "";
  const last = customer.lastOrderAt ?? customer.joinedAt;

  return (
    <li className="flex items-center gap-3 p-4 sm:gap-5 sm:p-5">
      <span aria-hidden="true" className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-zinc-800 text-base font-semibold text-zinc-200 sm:grid">{customer.name.charAt(0).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <Link href={customerAddress(customer)} className="break-words font-semibold leading-6 text-strong underline-offset-4 hover:underline">{customer.name}</Link>
        <p className={`text-sm leading-6 text-zinc-400 ${customer.phone ? "whitespace-nowrap" : "break-all"}`}>{customer.phone || customer.email}</p>
        {customer.isBlocked || customer.tags.length ? (
          <ul aria-label="Tags" className="mt-1 flex flex-wrap gap-1.5">
            {customer.isBlocked ? <li className="rounded-lg border border-red-500/40 bg-red-500/10 px-2 text-xs font-semibold leading-6 text-red-200">Blocked</li> : null}
            {customer.tags.map((tag) => <li key={tag} className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-xs font-semibold leading-6 text-zinc-300">{tag}</li>)}
          </ul>
        ) : null}
      </div>
      <div className="max-w-[45%] shrink-0 text-right sm:max-w-none">
        {customer.spent ? <p className="font-semibold leading-6 text-strong">{formatMoney(customer.spent)}</p> : null}
        <p className="text-sm leading-6 text-zinc-400">{ordersText(customer)}</p>
        {last ? <p className="hidden text-sm leading-6 text-zinc-500 sm:block">{customer.lastOrderAt ? "Last order" : "Joined"}: {when(last).replace(/, \d\d:\d\d$/, "")}</p> : null}
      </div>
      {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Write to ${customer.name} on WhatsApp`} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-zinc-700 text-zinc-300 transition hover:border-emerald-500 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"><MessageCircle aria-hidden="true" className="h-5 w-5" /></a> : null}
    </li>
  );
}
