"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../../components/listParts";
import { Numbers } from "../../components/Numbers";
import { ListRow, Panel } from "../../dashboard/Panel";
import { useData } from "../../lib/useData";
import { day, money, planName, statusText } from "../storeText";
import type { PlatformOverviewResponse, StoreListResponse, StoreStatus } from "../types";

type View = "all" | StoreStatus;

export default function ClientStoresPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <ClientStores />
      </AdminLayout>
    </AuthGuard>
  );
}

function ClientStores() {
  const [asked, setAsked] = useState({ view: "all" as View, search: "", page: 1 });
  const { view, search, page } = asked;
  const show = (next: Partial<typeof asked>) => setAsked((now) => ({ ...now, page: 1, ...next }));
  const { data, error, isLoading, mutate } = useData<StoreListResponse>(`/api/stores?${new URLSearchParams({ page: String(page), limit: "20", ...(search ? { search } : {}), ...(view === "all" ? {} : { status: view }) })}`);
  const overview = useData<PlatformOverviewResponse>("/api/stores/overview");
  const all = overview.data;
  const stores = data?.items ?? [];

  return (
    <ListPage>
      <PageHead title="Client stores" action={<div className="flex flex-wrap items-center gap-x-5 gap-y-2"><Link href="/platform/stores/copy" className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-300 underline underline-offset-4 transition hover:text-strong">Open a copy</Link><Link href="/platform/stores/new" className={primaryButton}>Open a new shop</Link></div>}>Every shop has its own products, orders and customers, and never sees those of another one.</PageHead>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs<View> label="Which shops" value={view} onChange={(next) => show({ view: next })} tabs={[["all", "All", all?.stores.total], ["active", "Open", all?.stores.byStatus.active], ["pending", "Not on yet", all?.stores.byStatus.pending], ["suspended", "Switched off", all?.stores.byStatus.suspended]]} />
        <div className="flex lg:w-96"><SearchBox label="Find a shop" placeholder="Name or web address" onSearch={(next) => show({ search: next })} /></div>
      </div>

      <ListState error={error} problem="The shops could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!stores.length} empty={search ? `Nothing found for “${search}”.` : view === "all" ? "No shops yet. Open the first one with the green button above." : "No shop here."}>
        <ul className={listFrame}>
          {stores.map((store) => (
            <li key={store._id}>
              <Link href={`/platform/stores/${store._id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 p-4 transition hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 sm:p-5">
                <span className="min-w-0 flex-1 basis-60">
                  <span className="block break-words font-semibold leading-6 text-strong">{store.name}{store.isDemo ? <span className="ml-2 text-sm font-semibold text-sky-300">Example shop</span> : null}</span>
                  <span className="block break-all text-sm leading-6 text-zinc-400">{store.slug}, since {day(store.createdAt)}</span>
                </span>
                <span className="flex gap-4 text-sm font-semibold leading-6 sm:gap-6"><span className="text-zinc-300">{planName[store.plan]}</span><span className={statusText[store.status].className}>{statusText[store.status].name}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={(next) => show({ page: next })} /> : null}

      <Panel title="All shops together" error={overview.error} onRetry={() => void overview.mutate()} isLoading={!all}>
        {all ? (
          <>
            <Numbers items={[...(all.sales.length ? all.sales.map(({ currency, symbol, revenue }): [string, string] => [all.sales.length > 1 ? `Sales in ${currency}` : "Sales", money(symbol, revenue)]) : [["Sales", "0"] as [string, string]]), ["Orders", all.orderSummary.totalOrders], ["Products", all.productCount], ["Customers", all.customerCount]]} />
            {all.topStores.length ? <ul className="divide-y divide-zinc-800 border-t border-zinc-800">{all.topStores.map((store) => <ListRow key={store.storeId} href={`/platform/stores/${store.storeId}`} title={store.name} text={store.orders === 1 ? "1 delivered order" : `${store.orders} delivered orders`} end={money(store.currencySymbol, store.revenue)} />)}</ul> : null}
          </>
        ) : null}
      </Panel>
    </ListPage>
  );
}
