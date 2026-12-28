import { Bell, BellRing } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { apiFetch } from "../../lib/api";
import { getImpersonatorSession, getStoredUser } from "../../lib/auth";
import { canHearNews, isApplePhone, isInstalled, keepNews } from "../../lib/phoneNews";
import { useData } from "../../lib/useData";
import { usePopover } from "../../lib/usePopover";
import { bellPath, type AdminNotification, type NotificationListResponse } from "../../notifications/types";
import { when } from "../../orders/steps";

/** What happened in the shop. It asks again every 30 seconds. */
export function NotificationBell() {
  const router = useRouter();
  const { ref, isOpen, setIsOpen } = usePopover();
  const { data, mutate } = useData<NotificationListResponse>(bellPath, 30);
  const news = data?.notifications ?? [];
  const unread = data?.summary.unread ?? 0;

  // Nobody has to wait for these. If one fails, the news only stays new.
  const seen = (path: string) => void apiFetch(`/api/notifications/${path}`, { method: "PATCH" }).then(() => mutate()).catch(() => undefined);

  // Somebody tapped on this piece of news on their phone, so they have seen it.
  const pathname = usePathname();
  useEffect(() => {
    const address = new URL(window.location.href);
    const id = address.searchParams.get("news");
    if (!id) return;
    address.searchParams.delete("news");
    window.history.replaceState(window.history.state, "", address);
    if (/^[a-f\d]{24}$/.test(id)) void apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" }).then(() => mutate()).catch(() => undefined);
  }, [pathname, mutate]);

  useEffect(() => {
    void keepNews(getStoredUser()?.id ?? "").catch(() => undefined);
  }, []);

  // The small number on the picture of the app.
  useEffect(() => {
    if (!data || !isInstalled()) return;
    void (unread ? navigator.setAppBadge?.(unread) : navigator.clearAppBadge?.())?.catch(() => undefined);
  }, [data, unread]);

  const canTurnOn = isOpen && !getImpersonatorSession() && (canHearNews() ? Notification.permission === "default" : isApplePhone() && !isInstalled());

  const open = (notification: AdminNotification) => {
    setIsOpen(false);
    if (!notification.isRead) seen(`${notification._id}/read`);
    if (notification.actionUrl.startsWith("/")) router.push(notification.actionUrl);
  };

  return (
    <div ref={ref} className="sm:relative">
      <button type="button" aria-expanded={isOpen} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} onClick={() => setIsOpen(!isOpen)} className="relative grid h-11 w-11 place-items-center rounded-xl text-zinc-300 transition hover:bg-zinc-800 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
        <Bell aria-hidden="true" className="h-5 w-5" />
        {unread ? <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1 text-xs font-bold leading-none text-zinc-950">{unread > 9 ? "9+" : unread}</span> : null}
      </button>
      {isOpen ? (
        <div className="absolute inset-x-3 top-full z-50 mt-1 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-xl shadow-black/20 sm:inset-x-auto sm:right-0 sm:mt-3 sm:w-96">
          <div className="flex min-h-14 items-center justify-between gap-2 border-b border-zinc-800 px-4">
            <p className="font-semibold text-strong">Notifications</p>
            {unread ? <button type="button" onClick={() => seen("mark-all-read")} className="min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">I have seen them all</button> : null}
          </div>
          <div className="max-h-[60vh] divide-y divide-zinc-800 overflow-y-auto">
            {news.length ? news.map((notification) => (
              <button key={notification._id} type="button" onClick={() => open(notification)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none">
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? "bg-transparent" : "bg-emerald-400"}`} />
                <span className="min-w-0 flex-1 text-sm leading-6">
                  <span className={`block break-words ${notification.isRead ? "font-medium text-zinc-300" : "font-semibold text-strong"}`}>{notification.title}</span>
                  <span className="line-clamp-2 break-words text-zinc-400">{notification.message}</span>
                  <span className="block text-zinc-500">{when(notification.createdAt)}</span>
                </span>
              </button>
            )) : <p className="px-4 py-10 text-center text-sm text-zinc-400">Nothing new.</p>}
          </div>
          {canTurnOn ? (
            <Link href="/notifications" onClick={() => setIsOpen(false)} className="flex min-h-12 items-center gap-3 border-t border-zinc-800 bg-emerald-500/10 px-4 py-2 text-sm font-semibold leading-6 text-emerald-300 transition hover:bg-emerald-500/20">
              <BellRing aria-hidden="true" className="h-5 w-5 shrink-0" /> Get a sound for new orders
            </Link>
          ) : null}
          <Link href="/notifications" onClick={() => setIsOpen(false)} className="flex min-h-12 items-center justify-center border-t border-zinc-800 text-sm font-semibold text-emerald-400 transition hover:bg-zinc-900">See all of them</Link>
        </div>
      ) : null}
    </div>
  );
}
