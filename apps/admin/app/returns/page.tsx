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
import { returnState, wishText } from "./returnText";
import type { ReturnFolder, ReturnRequest, ReturnRequestListResponse } from "./types";

const nothing: Record<ReturnFolder, string> = {
  open: "Nobody waits for an answer. When a customer wants to send something back, it shows here.",
  get waiting() { return say("No parcels on their way back, and no money to give back."); },
  finished: "Requests come here when they are done."
};

export default function ReturnsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Returns />
      </AdminLayout>
    </AuthGuard>
  );
}

function Returns() {
  const [folder, setFolder] = useState<ReturnFolder>("open");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<ReturnRequestListResponse>(`/api/returns?${new URLSearchParams({ page: String(page), limit: "20", folder, ...(search ? { search } : {}) })}`, 60);
  const { folders, requests = [] } = data ?? {};

  return (
    <ListPage>
      <PageHead title="Returns">People who want to send something back. Open one to answer it.</PageHead>

      <div className="space-y-3">
        <Tabs<ReturnFolder>
          label="Which returns"
          value={folder}
          onChange={(next) => {
            setFolder(next);
            setPage(1);
          }}
          tabs={[["open", "To answer", folders?.open], ["waiting", "In progress", folders?.waiting], ["finished", "Finished", folders?.finished]]}
        />
        <SearchBox
          label="Find a return"
          placeholder="Name, phone, email or number"
          onSearch={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
      </div>

      <ListState error={error} problem="Your returns could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!requests.length} empty={search ? `Nothing found for “${search}”.` : nothing[folder]}>
        <ul className={listFrame}>{requests.map((request) => <ReturnRow key={request._id} request={request} />)}</ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function ReturnRow({ request }: { request: ReturnRequest }) {
  const { formatMoney } = useMoney();
  const state = returnState(request);
  const amount = request.refundedAmount || request.approvedRefundAmount || request.requestedRefundAmount;
  return (
    <li>
      <Link href={`/returns/${request._id}`} className="block p-4 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:p-5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="break-words font-semibold leading-6 text-strong">{request.customerName}</span>
          <span className={`text-sm font-semibold leading-6 ${state.tone}`}>{state.text}</span>
        </span>
        <span className="mt-0.5 line-clamp-2 break-words text-sm leading-6 text-zinc-300">{wishText(request.requestType)}: {request.items.map((item) => (item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name)).join(", ")}</span>
        <span className="mt-0.5 block text-sm leading-6 text-zinc-500">{when(request.createdAt)}{amount > 0 ? ` · ${formatMoney(amount, request.currency)}` : ""}</span>
      </Link>
    </li>
  );
}
