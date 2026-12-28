"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, Tabs } from "../components/listParts";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { refreshData, useData } from "../lib/useData";
import { when } from "../orders/steps";
import { PhoneNews } from "./PhoneNews";
import { bellPath, type AdminNotification, type NotificationListResponse } from "./types";

export default function NotificationsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Notifications />
      </AdminLayout>
    </AuthGuard>
  );
}

function Notifications() {
  const router = useRouter();
  const toast = useAdminToast();
  const [show, setShow] = useState<"new" | "all">("new");
  const [page, setPage] = useState(1);
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, isLoading, mutate } = useData<NotificationListResponse>(`/api/notifications/my?page=${page}&limit=20${show === "new" ? "&isRead=false" : ""}`, 30);
  const { summary, notifications = [] } = data ?? {};

  const run = async (work: () => Promise<unknown>) => {
    setIsBusy(true);
    try {
      await work();
      setPage(1);
      await Promise.all([mutate(), refreshData(bellPath)]);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This did not work. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const open = (notification: AdminNotification) => {
    // Going there must not wait for this. If it fails, the news only stays new.
    if (!notification.isRead) void apiFetch(`/api/notifications/${notification._id}/read`, { method: "PATCH" }).then(() => Promise.all([mutate(), refreshData(bellPath)])).catch(() => undefined);
    if (notification.actionUrl.startsWith("/")) router.push(notification.actionUrl);
  };

  return (
    <ListPage>
      <PageHead title="Notifications" action={summary?.unread ? <button type="button" disabled={isBusy} onClick={() => void run(() => apiFetch("/api/notifications/mark-all-read", { method: "PATCH" }))} className={`${primaryButton} disabled:opacity-60`}>I have seen them all</button> : null}>
        New orders, stock that runs out, new reviews and messages. Your whole team sees these.
      </PageHead>

      <PhoneNews />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<"new" | "all">
          label="Which notifications"
          value={show}
          onChange={(next) => {
            setShow(next);
            setPage(1);
          }}
          tabs={[["new", "New", summary?.unread], ["all", "All of them"]]}
        />
        {show === "all" && summary?.read && (getStoredUser()?.staffTier ?? "owner") === "owner" ? <RowButton disabled={isBusy} onClick={() => void run(() => apiFetch("/api/notifications/read/clear?scope=my", { method: "DELETE" }))}>Clear the ones we have seen</RowButton> : null}
      </div>

      <ListState error={error} problem="Your notifications could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!notifications.length} empty={show === "new" ? "Nothing new. You have seen it all." : "Nothing has happened yet. Your first order will show up here."}>
        <ul className={listFrame}>
          {notifications.map((notification) => (
            <li key={notification._id}>
              <button type="button" onClick={() => open(notification)} className="flex w-full gap-3 p-4 text-left transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:gap-4 sm:p-5">
                <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${notification.isRead ? "bg-transparent" : "bg-emerald-400"}`}>{notification.isRead ? null : <span className="sr-only">New</span>}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className={`break-words leading-6 ${notification.isRead ? "font-medium text-zinc-300" : "font-semibold text-strong"}`}>{notification.title}</span>
                    <span className="text-sm leading-6 text-zinc-500">{when(notification.createdAt)}</span>
                  </span>
                  <span className="mt-0.5 block break-words text-sm leading-6 text-zinc-400">{notification.message}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}
