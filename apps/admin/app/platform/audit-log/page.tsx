"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { listFrame, ListPage, ListState, Loading, PageHead, Pager } from "../../components/listParts";
import { Select } from "../../components/simpleForm";
import { useData } from "../../lib/useData";
import { actionChoices, activityText, moment } from "../storeText";
import type { AuditLogListResponse } from "../types";

/** Reading the web address needs a border around it, or the build of the admin stops here. */
export default function ActivityLogPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Suspense fallback={<ListPage><Loading /></ListPage>}>
          <ActivityLog />
        </Suspense>
      </AdminLayout>
    </AuthGuard>
  );
}

function ActivityLog() {
  const storeId = useSearchParams().get("storeId") ?? "";
  const [asked, setAsked] = useState({ action: "", page: 1 });
  const { data, error, isLoading, mutate } = useData<AuditLogListResponse>(`/api/stores/audit-log?${new URLSearchParams({ page: String(asked.page), limit: "25", ...(storeId ? { storeId } : {}), ...(asked.action ? { action: asked.action } : {}) })}`);
  const entries = data?.items ?? [];

  return (
    <ListPage>
      <PageHead title="Activity log" back={storeId ? ["This shop", `/platform/stores/${storeId}`] : undefined}>What was done to {storeId ? "this shop" : "every shop"}, by whom and when.{storeId ? <> <Link href="/platform/audit-log" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">Show all shops</Link></> : null}</PageHead>

      <div className="sm:max-w-xs"><Select label="Show" value={asked.action} onChange={(action) => setAsked({ action, page: 1 })} options={actionChoices} /></div>

      <ListState error={error} problem="The log could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!entries.length} empty="Nothing here yet.">
        <ol className={listFrame}>
          {entries.map((entry) => {
            const { title, details } = activityText(entry);
            return (
              <li key={entry._id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 p-4 text-sm leading-6 sm:p-5">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="break-words text-base font-semibold text-strong">{title}{entry.storeSlug ? <span className="font-normal text-zinc-400">: {entry.storeId && entry.action !== "store.deleted" ? <Link href={`/platform/stores/${entry.storeId}`} className="text-emerald-400 underline-offset-4 hover:underline">{entry.storeSlug}</Link> : entry.storeSlug}</span> : null}</p>
                  {details ? <p className="break-words text-zinc-400">{details}</p> : null}
                </div>
                <p className="text-zinc-400 sm:text-right"><span className="block break-all text-zinc-300">{entry.actorEmail}</span>{moment(entry.createdAt)}</p>
              </li>
            );
          })}
        </ol>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={(page) => setAsked((now) => ({ ...now, page }))} /> : null}
    </ListPage>
  );
}
