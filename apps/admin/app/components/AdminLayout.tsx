"use client";

import { Bell, ExternalLink, Menu, Search, X, Package, Receipt, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import useSWR from "swr";
import { apiFetch } from "../lib/api";
import { endImpersonation, getImpersonatorSession, getStoredUser, logout } from "../lib/auth";
import { storefrontUrl } from "../lib/storefront";
import type { AdminNotification, NotificationListResponse } from "../notifications/types";
import { menuFor } from "./adminMenu";
import { SideMenu } from "./SideMenu";

const personLevels = { owner: "Owner", manager: "Manager", staff: "Staff", viewer: "Can only look" } as const;

const relativeTime = (isoDate: string) => {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
};

/**
 * Polls rather than pushing — there is no websocket/SSE layer in this app
 * yet. 30s keeps the badge close to live without hammering the API; a
 * dedicated real-time channel would be the natural upgrade later.
 */
function useNotificationBellData() {
  return useSWR<NotificationListResponse>(
    "/api/notifications/my?limit=8",
    async () => {
      const response = await apiFetch<NotificationListResponse>("/api/notifications/my?limit=8");
      return response.data as NotificationListResponse;
    },
    { refreshInterval: 30_000, dedupingInterval: 5_000 }
  );
}

function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data, mutate } = useNotificationBellData();
  const notifications = data?.notifications ?? [];
  const unreadCount = data?.summary.unread ?? 0;

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const openNotification = async (notification: AdminNotification) => {
    setIsOpen(false);
    if (!notification.isRead) {
      try {
        await apiFetch(`/api/notifications/${notification._id}/read`, { method: "PATCH" });
        void mutate();
      } catch {
        // A stale read state on a background fetch failure isn't worth blocking navigation over.
      }
    }
    if (notification.actionUrl) {
      window.location.assign(notification.actionUrl);
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch("/api/notifications/mark-all-read", { method: "PATCH" });
      void mutate();
    } catch {
      // Best-effort — the dropdown will simply reflect stale counts until the next poll.
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative inline-flex h-10 min-h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-400 px-1 text-[10px] font-black text-zinc-950">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#0D031B] shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <p className="text-sm font-bold text-white">Notifications</p>
            {unreadCount > 0 ? (
              <button type="button" onClick={() => void markAllRead()} className="text-xs font-semibold text-emerald-400 hover:text-emerald-300">
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-zinc-500">You&apos;re all caught up.</p>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification._id}
                  type="button"
                  onClick={() => void openNotification(notification)}
                  className="flex w-full min-w-0 items-start gap-3 border-b border-white/5 px-4 py-3 text-left transition last:border-b-0 hover:bg-white/[0.04]"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? "bg-transparent" : "bg-emerald-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm ${notification.isRead ? "font-medium text-zinc-400" : "font-bold text-white"}`}>{notification.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-zinc-500">{notification.message}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-600">{relativeTime(notification.createdAt)}</p>
                  </div>
                </button>
              ))
            )}
          </div>
          <Link
            href="/notifications"
            onClick={() => setIsOpen(false)}
            className="block border-t border-white/10 px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.1em] text-emerald-400 hover:bg-white/[0.04] hover:text-emerald-300"
          >
            View all notifications
          </Link>
        </div>
      ) : null}
    </div>
  );
}

type GlobalSearchResult = {
  query: string;
  products: Array<{ id: string; name: string; slug: string; image: string; price: number; stock: number }>;
  orders: Array<{ id: string; customerName: string; customerEmail: string; totalAmount: number; status: string; createdAt: string }>;
  customers: Array<{ id: string; name: string; email: string }>;
};

const emptySearchResult: GlobalSearchResult = { query: "", products: [], orders: [], customers: [] };

function GlobalSearchBox() {
  const [term, setTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<GlobalSearchResult>(emptySearchResult);
  const [isSearching, setIsSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedTerm(term.trim()), 300);
    return () => clearTimeout(timeout);
  }, [term]);

  useEffect(() => {
    if (debouncedTerm.length < 2) {
      setResult(emptySearchResult);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    apiFetch<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(debouncedTerm)}`)
      .then((response) => {
        if (!cancelled) setResult(response.data ?? emptySearchResult);
      })
      .catch(() => {
        if (!cancelled) setResult(emptySearchResult);
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedTerm]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const hasResults = result.products.length > 0 || result.orders.length > 0 || result.customers.length > 0;
  const showDropdown = isOpen && debouncedTerm.length >= 2;

  const closeAndNavigate = (href: string) => {
    setIsOpen(false);
    setTerm("");
    window.location.assign(href);
  };

  return (
    <div ref={containerRef} className="relative hidden sm:block">
      <div className="flex h-10 min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm text-zinc-300 transition focus-within:border-emerald-400/40">
        <Search className="h-4 w-4 shrink-0 text-zinc-500" />
        <input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder="Search products, orders, customers..."
          className="w-36 min-w-0 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none md:w-44 2xl:w-56"
        />
      </div>

      {showDropdown ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#0D031B] shadow-2xl shadow-black/40">
          <div className="max-h-[28rem] overflow-y-auto">
            {isSearching ? (
              <p className="px-4 py-8 text-center text-sm text-zinc-500">Searching...</p>
            ) : !hasResults ? (
              <p className="px-4 py-8 text-center text-sm text-zinc-500">No matches for &quot;{debouncedTerm}&quot;.</p>
            ) : (
              <>
                {result.products.length > 0 ? (
                  <div className="border-b border-white/5 py-2">
                    <p className="px-4 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">Products</p>
                    {result.products.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => closeAndNavigate(`/products/${product.id}`)}
                        className="flex w-full min-w-0 items-center gap-3 px-4 py-2 text-left transition hover:bg-white/[0.04]"
                      >
                        <Package className="h-4 w-4 shrink-0 text-zinc-500" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{product.name}</p>
                        </div>
                        <span className={`shrink-0 text-xs font-semibold ${product.stock > 0 ? "text-zinc-500" : "text-red-400"}`}>
                          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}

                {result.orders.length > 0 ? (
                  <div className="border-b border-white/5 py-2">
                    <p className="px-4 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">Orders</p>
                    {result.orders.map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => closeAndNavigate(`/orders/${order.id}`)}
                        className="flex w-full min-w-0 items-center gap-3 px-4 py-2 text-left transition hover:bg-white/[0.04]"
                      >
                        <Receipt className="h-4 w-4 shrink-0 text-zinc-500" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{order.customerName}</p>
                          <p className="truncate text-xs text-zinc-500">{order.customerEmail}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-zinc-500">{order.status}</span>
                      </button>
                    ))}
                  </div>
                ) : null}

                {result.customers.length > 0 ? (
                  <div className="py-2">
                    <p className="px-4 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">Customers</p>
                    {result.customers.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => closeAndNavigate(`/customers/${customer.id}`)}
                        className="flex w-full min-w-0 items-center gap-3 px-4 py-2 text-left transition hover:bg-white/[0.04]"
                      >
                        <Users className="h-4 w-4 shrink-0 text-zinc-500" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{customer.name}</p>
                          <p className="truncate text-xs text-zinc-500">{customer.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // Routes deliberately excluded from the legacy light-theme retrofit below:
  // unlike the rest of the Website Builder section, these were rebuilt fully
  // dark-native (zinc-900/950 surfaces, emerald accents) rather than relying
  // on it. Keeping a dark-native page in the retrofit mismatches its broad
  // ".rounded-2xl.border" dark-background rule against the page's own
  // intentionally-colored controls (e.g. an emerald "Save" button, or an
  // active-state tab), forcing their background back to dark zinc while
  // leaving near-black text untouched — invisible text-on-background.
  const darkNativeWebsiteBuilderRoutes = ["/website-builder", "/website-builder/pages/home/sections/hero"];
  const isWebsiteBuilderRoute = pathname.startsWith("/website-builder") && !darkNativeWebsiteBuilderRoutes.includes(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = getStoredUser();
  const isPlatformAdmin = user?.role === "platform_admin";
  const menu = menuFor(user);
  const impersonator = getImpersonatorSession();

  useEffect(() => {
    if (!isSidebarOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setIsSidebarOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [isSidebarOpen]);

  const exitImpersonation = () => {
    endImpersonation();
    router.push("/platform/stores");
  };

  const sidebar = (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[304px] flex-col border-r border-white/10 bg-[#0D031B] shadow-2xl shadow-black/40 transition-[transform,visibility] duration-300 motion-reduce:transition-none lg:translate-x-0 ${
        isSidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full lg:visible"
      }`}
    >
      <div className="flex h-[76px] items-center justify-between border-b border-white/10 bg-white/[0.03] px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-950/30 ring-1 ring-white/20">
            SP
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-black leading-none tracking-tight text-white">
              ShopPilot CMS
            </p>
            <p className="mt-1 text-xs font-medium text-zinc-400">Store admin suite</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setIsSidebarOpen(false)}
          className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Admin pages" className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
        <SideMenu menu={menu} pathname={pathname} onNavigate={() => setIsSidebarOpen(false)} />
      </nav>

      <div className="border-t border-white/10 p-3">
        {!isPlatformAdmin && (
          <a
            href={storefrontUrl()}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            See your store <ExternalLink className="h-4 w-4" />
          </a>
        )}
        <Link href="/my-password" onClick={() => setIsSidebarOpen(false)} className="mt-1 flex min-h-11 items-center justify-center rounded-2xl px-3 text-sm font-medium text-zinc-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
          Change my password
        </Link>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0D031B] text-zinc-100">
      {sidebar}

      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <div className="min-w-0 lg:pl-[304px]">
        {/* Scrolls away with the page: side panels count on a header of one fixed height. */}
        {impersonator ? (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-500 px-4 py-2 text-center text-xs font-bold text-amber-950 sm:text-sm">
            <span>
              Viewing as {user?.name ?? "this admin"} ({user?.email}) &mdash; signed in by {impersonator.user.name}
            </span>
            <button
              type="button"
              onClick={exitImpersonation}
              className="rounded-full border border-amber-950/30 bg-amber-950/10 px-3 py-1 text-xs font-black uppercase tracking-wide transition hover:bg-amber-950/20"
            >
              Exit to platform console
            </button>
          </div>
        ) : null}
        <div className="sticky top-0 z-20">
        {/* Opaque rather than 90% + backdrop-blur-xl: the filter put this whole
            bar on its own composited layer, which drops subpixel antialiasing
            for every label in it. At 90% opacity the glass was barely
            perceptible, so it cost sharpness across the entire chrome for
            almost no visual gain. */}
        <header className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D031B] px-4 py-3 shadow-2xl shadow-black/20 sm:flex-nowrap lg:px-6">
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-bold text-zinc-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 lg:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
              Menu
            </button>
            <div className="hidden min-w-0 sm:block">
              <p className="whitespace-nowrap text-[15px] font-black leading-none tracking-tight text-white">
                Admin Workspace
              </p>
              <p className="mt-1 hidden whitespace-nowrap text-xs font-medium text-zinc-400 2xl:block">
                Manage ecommerce content and operations
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
            {!isPlatformAdmin && (
              <>
                <GlobalSearchBox />
                <NotificationBell />
                <Link
                  href="/website-builder"
                  className="hidden min-h-10 items-center rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-bold text-zinc-200 transition hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 xl:inline-flex"
                >
                  Home page
                </Link>
                <Link
                  href={storefrontUrl()}
                  target="_blank"
                  className="hidden min-h-10 items-center rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-bold text-zinc-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 xl:inline-flex"
                >
                  See your store
                </Link>
              </>
            )}
            <Link href="/my-password" title="Change my password" aria-label={`${user?.name ?? "Admin"}: change my password`} className="hidden items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 shadow-sm transition hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-xs font-black text-zinc-950">
                {(user?.name ?? "A").slice(0, 1)}
              </div>
              <div className="hidden min-w-0 text-right xl:block">
                <p className="max-w-40 truncate text-sm font-bold leading-none text-white">
                  {user?.name ?? "Admin"}
                </p>
                <p className="mt-1 max-w-40 truncate text-xs font-medium text-zinc-400">
                  {isPlatformAdmin ? "Platform" : personLevels[user?.staffTier ?? "owner"]}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="min-h-10 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-bold text-zinc-200 transition hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
            >
              Logout
            </button>
          </div>
        </header>
        </div>
        <main
          className={`admin-dark-surface min-w-0 overflow-x-clip px-3 py-5 sm:px-4 sm:py-6 lg:px-6 xl:px-8 ${isWebsiteBuilderRoute ? "website-builder-surface" : ""}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
