"use client";

import { ExternalLink, Menu, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { readTheme, wearTheme } from "../lib/adminTheme";
import { endImpersonation, getImpersonatorSession, getStoredUser } from "../lib/auth";
import { storefrontUrl } from "../lib/storefront";
import { menuFor } from "./adminMenu";
import { AccountMenu } from "./frame/AccountMenu";
import { NotificationBell } from "./frame/NotificationBell";
import { StoreSearch } from "./frame/StoreSearch";
import { SideMenu } from "./SideMenu";

const iconButton = "grid h-11 w-11 shrink-0 place-items-center rounded-xl text-zinc-300 transition hover:bg-zinc-800 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 lg:hidden";

/** The frame of every page: the menu at the side, and search, news and the account at the top. */
export function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const user = getStoredUser();
  const isPlatformAdmin = user?.role === "platform_admin";
  const menu = menuFor(user);
  const impersonator = getImpersonatorSession();

  useEffect(() => {
    if (!isMenuOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setIsMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [isMenuOpen]);

  useEffect(() => {
    wearTheme(readTheme());
    // "Auto" follows the phone or computer, also when it changes in the evening.
    const device = window.matchMedia("(prefers-color-scheme: light)");
    const follow = () => wearTheme(readTheme());
    device.addEventListener("change", follow);
    return () => device.removeEventListener("change", follow);
  }, []);

  const leaveStore = () => {
    endImpersonation();
    router.push("/platform/stores");
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-page text-zinc-200">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[288px] max-w-[88vw] flex-col border-r border-zinc-800 bg-bar transition-[transform,visibility] duration-300 motion-reduce:transition-none lg:translate-x-0 ${isMenuOpen ? "visible translate-x-0" : "invisible -translate-x-full lg:visible"}`}>
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-zinc-800 px-4">
          <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-sm font-black text-zinc-950">SP</span>
          <span className="min-w-0 flex-1 text-base font-bold text-strong">ShopPilot</span>
          <button type="button" aria-label="Close the menu" onClick={() => setIsMenuOpen(false)} className={iconButton}><X aria-hidden="true" className="h-5 w-5" /></button>
        </div>
        <nav aria-label="Admin pages" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <SideMenu menu={menu} pathname={pathname} onNavigate={() => setIsMenuOpen(false)} />
        </nav>
        {isPlatformAdmin ? null : (
          <div className="border-t border-zinc-800 p-3">
            <a href={storefrontUrl()} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              See your store <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        )}
      </aside>

      {isMenuOpen ? <button type="button" aria-label="Close the menu" onClick={() => setIsMenuOpen(false)} className="fixed inset-0 z-30 bg-black/60 lg:hidden" /> : null}

      <div className="min-w-0 lg:pl-[288px]">
        {/* Scrolls away with the page: side panels count on a header of one fixed height. */}
        {impersonator ? (
          <div className="own-colours flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-400 px-4 py-1 text-center text-sm font-semibold text-amber-950">
            <span className="min-w-0 break-words">You are in this shop as {user?.name || user?.email}.</span>
            <button type="button" onClick={leaveStore} className="min-h-11 underline underline-offset-4">Back to all shops</button>
          </div>
        ) : null}
        <header className="sticky top-0 z-20 flex h-[76px] items-center gap-2 border-b border-zinc-800 bg-bar px-3 sm:gap-3 sm:px-4 lg:px-6">
          <button type="button" aria-label="Open the menu" onClick={() => setIsMenuOpen(true)} className={iconButton}><Menu aria-hidden="true" className="h-6 w-6" /></button>
          {isPlatformAdmin ? <span className="flex-1" /> : <StoreSearch menu={menu} />}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
            {isPlatformAdmin ? null : <NotificationBell />}
            <AccountMenu user={user} />
          </div>
        </header>
        <main className="admin-page min-h-[calc(100vh-76px)] min-w-0 overflow-x-clip [background:var(--admin-picture)] sm:px-2 lg:px-4">{children}</main>
      </div>
    </div>
  );
}
