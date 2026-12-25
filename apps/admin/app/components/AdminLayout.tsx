"use client";

import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronRight,
  CreditCard,
  FileText,
  Home,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tags,
  Truck,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import useSWR from "swr";
import { apiFetch } from "../lib/api";
import { MotionProvider } from "./motion";
import { endImpersonation, getImpersonatorSession, getStoredUser, logout } from "../lib/auth";
import { storefrontUrl } from "../lib/storefront";
import type { AdminNotification, NotificationListResponse } from "../notifications/types";

type SidebarNode = {
  id: string;
  label: string;
  href?: string;
  icon?: ComponentType<{ className?: string }>;
  description?: string;
  children?: SidebarNode[];
};

const sidebarItems: SidebarNode[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    children: [
      { id: "dashboard-home", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    id: "commerce",
    label: "Commerce",
    icon: ShoppingBag,
    children: [
      { id: "products", label: "Products", href: "/products", icon: Package },
      { id: "categories", label: "Categories", href: "/categories", icon: Tags },
      { id: "orders", label: "Orders", href: "/orders", icon: Receipt },
      { id: "customers", label: "Customers", href: "/customers", icon: Users },
      { id: "waiting-customers", label: "Waiting Customers", href: "/waiting-customers", icon: Bell },
      { id: "inventory", label: "Inventory", href: "/inventory", icon: Boxes },
      { id: "coupons", label: "Coupons", href: "/coupons", icon: Tags },
      { id: "reviews", label: "Reviews", href: "/reviews", icon: Star },
    ],
  },
  {
    id: "website-builder",
    label: "Website Builder",
    icon: LayoutTemplate,
    children: [
      {
        id: "builder-pages",
        label: "Pages",
        icon: FileText,
        children: [
          {
            id: "builder-overview",
            label: "Builder Overview",
            href: "/website-builder",
            icon: LayoutTemplate,
          },
          {
            id: "builder-home",
            label: "Home",
            icon: Home,
            children: [
              {
                id: "home-announcement-bar",
                label: "Announcement Bar",
                href: "/announcement-bar",
                icon: Bell,
              },
              {
                id: "home-hero",
                label: "Hero Section",
                href: "/website-builder/pages/home/sections/hero",
                icon: Image,
              },
              {
                id: "home-featured-collections",
                label: "Featured Collections",
                href: "/website-builder/pages/home/sections/collections",
                icon: LayoutTemplate,
              },
              {
                id: "home-new-arrivals",
                label: "New Arrivals",
                href: "/website-builder/pages/home/sections/product-rows?section=new-arrivals",
                icon: Package,
              },
              {
                id: "home-trending-products",
                label: "Trending Products",
                href: "/website-builder/pages/home/sections/product-rows?section=trending-products",
                icon: BarChart3,
              },
              {
                id: "home-shop-by-category",
                label: "Shop by Category",
                href: "/website-builder/pages/home/sections/categories",
                icon: Tags,
              },
              {
                id: "home-promotional-banner",
                label: "Promotional Banner",
                href: "/website-builder/pages/home/sections/promotional-banner",
                icon: Image,
              },
              {
                id: "home-testimonials",
                label: "Testimonials",
                href: "/website-builder/pages/home/sections/testimonials",
                icon: MessageCircle,
              },
              {
                id: "home-newsletter",
                label: "Newsletter Section",
                href: "/website-builder/pages/home/sections/newsletter",
                icon: Mail,
              },
            ],
          },
          {
            id: "builder-about",
            label: "About",
            icon: FileText,
            children: [
              { id: "about-hero", label: "About Hero", href: "/pages?slug=about&section=hero" },
              {
                id: "about-brand-story",
                label: "Brand Story",
                href: "/pages?slug=about&section=brand-story",
              },
              {
                id: "about-mission",
                label: "Mission Section",
                href: "/pages?slug=about&section=mission",
              },
              { id: "about-team", label: "Team Section", href: "/pages?slug=about&section=team" },
            ],
          },
          {
            id: "builder-contact",
            label: "Contact",
            icon: MapPin,
            children: [
              { id: "contact-hero", label: "Contact Hero", href: "/contact?section=hero" },
              { id: "contact-form", label: "Contact Form", href: "/contact?section=form" },
              {
                id: "contact-store-location",
                label: "Store Location",
                href: "/settings?section=store-location",
              },
              { id: "contact-faq", label: "FAQ Section", href: "/faqs" },
            ],
          },
          {
            id: "builder-product-detail",
            label: "Product Detail",
            href: "/website-builder/pages/product-detail",
            icon: Package,
          },
        ],
      },
    ],
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: Newspaper,
    children: [
      { id: "banners", label: "Banners", href: "/banners", icon: Image },
      { id: "newsletter", label: "Newsletter Subscribers", href: "/newsletter", icon: Mail },
      { id: "contact", label: "Contact Messages", href: "/contact", icon: MessageCircle },
      { id: "faqs", label: "FAQs", href: "/faqs", icon: Search },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    icon: Wallet,
    children: [
      { id: "payments-list", label: "Payments", href: "/payments", icon: CreditCard },
      { id: "invoices", label: "Invoices", href: "/invoices", icon: Receipt },
      { id: "returns", label: "Returns / Refunds", href: "/returns", icon: RotateCcw },
    ],
  },
  {
    id: "store-setup",
    label: "Store Setup",
    icon: SlidersHorizontal,
    children: [
      { id: "settings", label: "Store Settings", href: "/settings", icon: Settings },
      { id: "shipping", label: "Shipping", href: "/shipping", icon: Truck },
      { id: "tax", label: "Tax", href: "/tax", icon: Receipt },
      { id: "navigation", label: "Navigation Menu", href: "/navigation", icon: LayoutTemplate },
      {
        id: "footer",
        label: "Footer Builder",
        href: "/settings?section=footer",
        icon: LayoutTemplate,
      },
      { id: "uploads", label: "Uploads", href: "/uploads", icon: Image },
    ],
  },
  {
    id: "system",
    label: "System",
    icon: Shield,
    children: [
      { id: "admin-users", label: "Admin Users", href: "/customers?role=admin", icon: UserCog },
      { id: "roles", label: "Roles & Permissions", href: "/settings?section=roles", icon: Shield },
      { id: "notifications", label: "Notifications", href: "/notifications", icon: Bell },
      { id: "analytics", label: "Analytics", href: "/analytics", icon: BarChart3 },
      { id: "general-settings", label: "General Settings", href: "/settings", icon: Settings },
    ],
  },
];

const platformSidebarItems: SidebarNode[] = [
  {
    id: "platform",
    label: "Platform",
    icon: Building2,
    children: [
      { id: "platform-stores", label: "Client Stores", href: "/platform/stores", icon: Building2 },
      { id: "platform-audit-log", label: "Activity Log", href: "/platform/audit-log", icon: Shield },
    ],
  },
];

const storageKey = "shoppilot_admin_sidebar_open_groups";

const splitUrl = (value: string) => {
  const [path = "", query = ""] = value.split("?");
  return { path, query };
};

const isHrefActive = (href: string | undefined, currentUrl: string) => {
  if (!href) return false;
  const current = splitUrl(currentUrl);
  const target = splitUrl(href);

  if (target.query) return currentUrl === href;
  return current.path === target.path || current.path.startsWith(`${target.path}/`);
};

const isHrefExact = (href: string | undefined, currentUrl: string) => {
  if (!href) return false;
  const current = splitUrl(currentUrl);
  const target = splitUrl(href);
  return target.query ? currentUrl === href : current.path === target.path && !current.query;
};

const isNodeActive = (node: SidebarNode, currentUrl: string): boolean => {
  const selfActive = isHrefActive(node.href, currentUrl);
  return selfActive || Boolean(node.children?.some((child) => isNodeActive(child, currentUrl)));
};

const collectActiveIds = (nodes: SidebarNode[], currentUrl: string, ids = new Set<string>()) => {
  nodes.forEach((node) => {
    if (isNodeActive(node, currentUrl)) {
      ids.add(node.id);
      if (node.children) collectActiveIds(node.children, currentUrl, ids);
    }
  });
  return ids;
};

const defaultOpenGroups = (currentUrl: string, navItems: SidebarNode[]) => {
  const activeIds = collectActiveIds(navItems, currentUrl);
  return new Set<string>(["dashboard", "commerce", "website-builder", "platform", ...activeIds]);
};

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
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const currentUrl = queryString ? `${pathname}?${queryString}` : pathname;
  // Routes deliberately excluded from the legacy light-theme retrofit below:
  // unlike the rest of the Website Builder section, these were rebuilt fully
  // dark-native (zinc-900/950 surfaces, emerald accents) rather than relying
  // on it. Keeping a dark-native page in the retrofit mismatches its broad
  // ".rounded-2xl.border" dark-background rule against the page's own
  // intentionally-colored controls (e.g. an emerald "Save" button, or an
  // active-state tab), forcing their background back to dark zinc while
  // leaving near-black text untouched — invisible text-on-background.
  const darkNativeWebsiteBuilderRoutes = ["/website-builder/pages/home/sections/hero"];
  const isWebsiteBuilderRoute = pathname.startsWith("/website-builder") && !darkNativeWebsiteBuilderRoutes.includes(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = getStoredUser();
  const isPlatformAdmin = user?.role === "platform_admin";
  const navItems = isPlatformAdmin ? platformSidebarItems : sidebarItems;
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => defaultOpenGroups(currentUrl, navItems));
  const impersonator = getImpersonatorSession();

  const exitImpersonation = () => {
    endImpersonation();
    router.push("/platform/stores");
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setOpenGroups(new Set([...JSON.parse(saved), ...defaultOpenGroups(currentUrl, navItems)]));
      } else {
        setOpenGroups(defaultOpenGroups(currentUrl, navItems));
      }
    } catch {
      setOpenGroups(defaultOpenGroups(currentUrl, navItems));
    }
  }, [currentUrl]);

  const toggleGroup = (id: string) => {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const sidebar = (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[304px] flex-col border-r border-white/10 bg-[#0D031B] shadow-2xl shadow-black/40 transition-transform duration-300 lg:translate-x-0 ${
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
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

      <div className="mx-3 mt-3 rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-3">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">
          Today&apos;s focus
        </p>
        <p className="mt-1 text-sm font-semibold leading-5 text-white">
          Build, preview, and manage your store from one clean workspace.
        </p>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
        <div className="space-y-2">
          {navItems.map((node) => (
            <SidebarNodeItem
              key={node.id}
              node={node}
              depth={0}
              currentUrl={currentUrl}
              openGroups={openGroups}
              onToggle={toggleGroup}
              onNavigate={() => setIsSidebarOpen(false)}
            />
          ))}
        </div>
      </nav>

      {!isPlatformAdmin && (
        <div className="border-t border-white/10 p-3">
          <Link
            href="/website-builder"
            onClick={() => setIsSidebarOpen(false)}
            className="flex min-h-11 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-3 text-sm font-black text-emerald-200 transition hover:bg-emerald-400 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Open Website Builder
          </Link>
        </div>
      )}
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
                  Builder
                </Link>
                <Link
                  href={storefrontUrl()}
                  target="_blank"
                  className="hidden min-h-10 items-center rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-bold text-zinc-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 xl:inline-flex"
                >
                  Storefront
                </Link>
              </>
            )}
            <div className="hidden items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 shadow-sm sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-xs font-black text-zinc-950">
                {(user?.name ?? "A").slice(0, 1)}
              </div>
              <div className="hidden min-w-0 text-right xl:block">
                <p className="max-w-40 truncate text-sm font-bold leading-none text-white">
                  {user?.name ?? "Admin"}
                </p>
                <p className="mt-1 max-w-40 truncate text-xs font-medium text-zinc-400">
                  {user?.role ?? "admin"}
                </p>
              </div>
            </div>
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
          {/* Every section renders inside here, so the motion language — and
              its "reduce motion" handling — is inherited rather than wired up
              again per page. */}
          <MotionProvider>{children}</MotionProvider>
        </main>
      </div>
    </div>
  );
}

function SidebarNodeItem({
  node,
  depth,
  currentUrl,
  openGroups,
  onToggle,
  onNavigate,
}: {
  node: SidebarNode;
  depth: number;
  currentUrl: string;
  openGroups: Set<string>;
  onToggle: (id: string) => void;
  onNavigate: () => void;
}) {
  const hasChildren = Boolean(node.children?.length);
  const isOpen = openGroups.has(node.id);
  const isActive = isNodeActive(node, currentUrl);
  const exactActive = isHrefExact(node.href, currentUrl);
  const Icon = node.icon;

  const childIndent = depth > 0 ? "ml-4 border-l border-zinc-800 pl-2" : "";

  const buttonClass = useMemo(() => {
    if (exactActive)
      return "border border-emerald-400/40 bg-emerald-400/15 text-white shadow-lg shadow-emerald-950/20";
    if (isActive) return "border border-white/10 bg-white/[0.06] text-white";
    return depth === 0
      ? "border border-transparent text-zinc-300 hover:border-white/10 hover:bg-white/[0.05] hover:text-white"
      : "border border-transparent text-zinc-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-zinc-200";
  }, [depth, exactActive, isActive]);

  const rowHeight = depth === 0 ? "min-h-11" : depth === 1 ? "min-h-10" : "min-h-9";

  const iconClass = exactActive
    ? "bg-emerald-400 text-zinc-950"
    : isActive
      ? "bg-white/10 text-white"
      : "bg-white/[0.04] text-zinc-500 group-hover:text-zinc-300";

  const content = (
    <span
      className={`group relative flex ${rowHeight} w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold tracking-tight transition-all ${buttonClass}`}
    >
      {exactActive && (
        <span
          className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-emerald-500"
          aria-hidden="true"
        />
      )}

      {Icon ? (
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${iconClass}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      ) : depth > 1 ? (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${exactActive ? "bg-emerald-400" : "bg-zinc-700"}`}
        />
      ) : null}

      <span className="min-w-0 flex-1 truncate text-left">{node.label}</span>

      {hasChildren && (
        <ChevronRight
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90 text-white" : "text-zinc-500"}`}
        />
      )}
    </span>
  );

  return (
    <div className={depth === 0 ? "rounded-xl" : childIndent}>
      {node.href && !hasChildren ? (
        <Link href={node.href} onClick={onNavigate} className="min-w-0 flex-1">
          {content}
        </Link>
      ) : (
        <button
          type="button"
          aria-expanded={hasChildren ? isOpen : undefined}
          onClick={() => (hasChildren ? onToggle(node.id) : undefined)}
          className="w-full"
        >
          {content}
        </button>
      )}

      {hasChildren && (
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={`${depth === 0 ? "mt-1 space-y-1" : "mt-1 space-y-1"}`}>
              {node.children?.map((child) => (
                <SidebarNodeItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  currentUrl={currentUrl}
                  openGroups={openGroups}
                  onToggle={onToggle}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
