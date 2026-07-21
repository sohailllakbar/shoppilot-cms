"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { apiBaseUrl } from "../lib/storefront";
import { AnnouncementBar, type AnnouncementBarItem, type AnnouncementBarSettings } from "./AnnouncementBar";
import { useCartCount } from "./CartActionLink";
import { StorefrontFooter } from "./StorefrontFooter";
import { useWishlistCount } from "./WishlistActionLink";

const headerFetchTimeoutMs = 2500;

type NavigationItem = {
  _id: string;
  label: string;
  linkType: "dropdown" | "collection" | "category" | "product" | "page" | "custom";
  linkValue: string;
  parentId: string | null;
  opensInNewTab: boolean;
};

const navHref = (item: NavigationItem) => {
  if (item.linkType === "dropdown") return "#";
  if (item.linkType === "collection") return `/collections/${item.linkValue}`;
  if (item.linkType === "category") return `/categories/${item.linkValue}`;
  if (item.linkType === "product") return `/products/${item.linkValue}`;
  if (item.linkType === "page") return `/pages/${item.linkValue}`;
  return item.linkValue;
};

const navTypeLabel = (item: NavigationItem) => {
  if (item.linkType === "collection") return "Collection";
  if (item.linkType === "category") return "Category";
  if (item.linkType === "product") return "Product";
  if (item.linkType === "page") return "Page";
  if (item.linkType === "dropdown") return "Explore";
  return "Link";
};

const navDescription = (item: NavigationItem) => {
  if (item.linkType === "collection") return `Shop ${item.label} edits`;
  if (item.linkType === "category") return `Browse ${item.label} styles`;
  if (item.linkType === "product") return "View featured product";
  if (item.linkType === "page") return "Read store information";
  if (item.linkType === "dropdown") return "Open curated links";
  return item.linkValue.startsWith("/") ? "Open store page" : "Open link";
};

export function StorefrontHeader({ label = "Storefront" }: { label?: string }) {
  const [settings, setSettings] = useState({
    storeName: "Store",
    storeTagline: label,
    logo: "",
    headerLogoEnabled: true,
    headerStoreNameEnabled: true,
    headerSearchEnabled: true,
    headerAccountEnabled: true,
    headerWishlistEnabled: true,
    headerCartEnabled: true,
    headerCartLabel: "Basket"
  });
  const [navigationItems, setNavigationItems] = useState<NavigationItem[]>([]);
  const [announcementBar, setAnnouncementBar] = useState<{ settings: AnnouncementBarSettings; items: AnnouncementBarItem[] } | null>(null);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cartCount = useCartCount();
  const wishlistCount = useWishlistCount();

  const announcementDismissKey = announcementBar?.items.length ? `shoppilot_announcement_dismissed:${announcementBar.items.map((item) => item.id).join(":")}` : "";

  useEffect(() => {
    const loadHeader = async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), headerFetchTimeoutMs);

      try {
        const [settingsResponse, navigationResponse, announcementResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/api/settings`, { signal: controller.signal }),
          fetch(`${apiBaseUrl}/api/navigation/active?location=header`, { signal: controller.signal }),
          fetch(`${apiBaseUrl}/api/cms/announcement-bar`, { signal: controller.signal })
        ]);
        const settingsPayload = await settingsResponse.json();
        const navigationPayload = await navigationResponse.json();
        const announcementPayload = await announcementResponse.json();
        const loadedSettings = settingsPayload?.data?.settings;
        if (settingsPayload?.success && loadedSettings) {
          setSettings({
            storeName: loadedSettings.storeName || "Store",
            storeTagline: loadedSettings.storeTagline || label,
            logo: loadedSettings.logo || "",
            headerLogoEnabled: loadedSettings.headerLogoEnabled ?? true,
            headerStoreNameEnabled: loadedSettings.headerStoreNameEnabled ?? true,
            headerSearchEnabled: loadedSettings.headerSearchEnabled ?? true,
            headerAccountEnabled: loadedSettings.headerAccountEnabled ?? true,
            headerWishlistEnabled: loadedSettings.headerWishlistEnabled ?? true,
            headerCartEnabled: loadedSettings.headerCartEnabled ?? true,
            headerCartLabel: loadedSettings.headerCartLabel || "Basket"
          });
        }
        if (navigationPayload?.success && navigationPayload?.data?.navigationItems) {
          setNavigationItems(navigationPayload.data.navigationItems);
        }
        if (announcementPayload?.success && announcementPayload?.data?.settings && announcementPayload?.data?.items) {
          setAnnouncementBar(announcementPayload.data);
        }
      } catch {
        setSettings((current) => current);
      } finally {
        window.clearTimeout(timeout);
      }
    };

    void loadHeader();
  }, [label]);

  useEffect(() => {
    if (!announcementDismissKey || !announcementBar?.settings.showCloseButton || !announcementBar.settings.rememberClose) {
      setAnnouncementDismissed(false);
      return;
    }

    try {
      const dismissed = window.localStorage.getItem(announcementDismissKey);
      setAnnouncementDismissed(dismissed === "true");
    } catch {
      setAnnouncementDismissed(false);
    }
  }, [announcementDismissKey]);

  const initials = settings.storeName.slice(0, 2).toUpperCase() || "ST";
  const topItems = navigationItems.filter((item) => !item.parentId);
  const fallbackItems: Array<{ label: string; href: string; target?: string }> = [
    { label: "Shop", href: "/products" },
    { label: "Categories", href: "/categories" },
    { label: "Support", href: "/contact" }
  ];
  const mobileNavItems = topItems.length ? topItems : fallbackItems.map((item, index) => ({
    _id: `fallback-${index}`,
    label: item.label,
    linkType: "custom" as const,
    linkValue: item.href,
    parentId: null,
    opensInNewTab: false
  }));
  const visibleAnnouncementBar = announcementDismissed ? null : announcementBar;
  const dismissAnnouncement = () => {
    if (announcementBar?.settings.rememberClose && announcementDismissKey) {
      try {
        window.localStorage.setItem(announcementDismissKey, "true");
      } catch {
        // ignore
      }
    }
    setAnnouncementDismissed(true);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur">
      {visibleAnnouncementBar && visibleAnnouncementBar.settings.position !== "below_header" ? (
        <AnnouncementBar
          settings={visibleAnnouncementBar.settings}
          items={visibleAnnouncementBar.items}
          onDismiss={visibleAnnouncementBar.settings.showCloseButton ? dismissAnnouncement : undefined}
        />
      ) : null}
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-10">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(true)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-950 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 lg:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
          </svg>
        </button>

        <BrandLink settings={settings} initials={initials} />

        <DesktopNavigation items={topItems} navigationItems={navigationItems} fallbackItems={fallbackItems} />
        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {settings.headerSearchEnabled ? <HeaderActionLink href="/search" label="Search" icon="search" className="hidden min-[360px]:inline-flex" /> : null}
          {settings.headerWishlistEnabled ? <HeaderActionLink href="/wishlist" label="Wishlist" icon="heart" count={wishlistCount} className="hidden min-[430px]:inline-flex" /> : null}
          {settings.headerAccountEnabled ? <HeaderActionLink href="/account" label="Account" icon="account" className="hidden md:inline-flex" /> : null}
          {settings.headerCartEnabled ? <HeaderActionLink href="/cart" label={settings.headerCartLabel || "Basket"} icon="basket" count={cartCount} /> : null}
        </nav>
      </div>
      {visibleAnnouncementBar && visibleAnnouncementBar.settings.position === "below_header" ? (
        <AnnouncementBar
          settings={visibleAnnouncementBar.settings}
          items={visibleAnnouncementBar.items}
          onDismiss={visibleAnnouncementBar.settings.showCloseButton ? dismissAnnouncement : undefined}
        />
      ) : null}
      <PremiumMobileMenuDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        settings={settings}
        initials={initials}
        items={mobileNavItems}
        navigationItems={navigationItems}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />
    </header>
  );
}

function DesktopNavigation({ items, navigationItems, fallbackItems }: { items: NavigationItem[]; navigationItems: NavigationItem[]; fallbackItems: Array<{ label: string; href: string; target?: string }> }) {
  return (
    <nav className="hidden min-w-0 flex-1 items-center justify-center px-4 lg:flex">
      <div className="flex max-w-full items-center gap-1 overflow-hidden rounded-full border border-slate-200 bg-slate-50/80 p-1 shadow-sm">
        {items.length ? items.slice(0, 7).map((item) => {
          const children = navigationItems.filter((child) => child.parentId === item._id);
          return (
            <div key={item._id} className="group relative">
              <Link
                href={navHref(item)}
                target={item.opensInNewTab ? "_blank" : undefined}
                rel={item.opensInNewTab ? "noreferrer" : undefined}
                className="inline-flex h-10 max-w-[150px] items-center gap-2 rounded-full px-4 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-slate-950 hover:shadow-sm xl:max-w-[180px]"
              >
                <span className="truncate">{item.label}</span>
                {children.length ? <ChevronIcon /> : null}
              </Link>
              {children.length ? <DesktopDropdown parent={item} childrenItems={children} /> : null}
            </div>
          );
        }) : fallbackItems.map((item) => (
          <Link key={item.href} href={item.href} target={item.target} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-slate-950 hover:shadow-sm">
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function DesktopDropdown({ parent, childrenItems }: { parent: NavigationItem; childrenItems: NavigationItem[] }) {
  return (
    <div className="invisible absolute left-1/2 top-full z-40 mt-4 w-[340px] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-3 opacity-0 shadow-2xl shadow-slate-950/10 transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
      <div className="rounded-xl bg-slate-950 px-4 py-3 text-white">
        <p className="text-xs font-bold uppercase text-white/50">{navTypeLabel(parent)}</p>
        <p className="mt-1 text-base font-bold">{parent.label}</p>
        <p className="mt-1 text-xs leading-5 text-white/70">{navDescription(parent)}</p>
      </div>
      <div className="mt-2 space-y-1">
        {childrenItems.map((child) => (
          <Link
            key={child._id}
            href={navHref(child)}
            target={child.opensInNewTab ? "_blank" : undefined}
            rel={child.opensInNewTab ? "noreferrer" : undefined}
            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50"
          >
            <NavTypeIcon item={child} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-slate-950">{child.label}</span>
              <span className="mt-0.5 block truncate text-xs font-medium text-slate-500">{navDescription(child)}</span>
            </span>
            <span className="text-slate-300">-&gt;</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function NavTypeIcon({ item, compact = false }: { item: NavigationItem; compact?: boolean }) {
  const iconClassName = compact ? "h-3.5 w-3.5" : "h-4 w-4";
  const wrapperClassName = compact
    ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm"
    : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-800";

  return (
    <span className={wrapperClassName}>
      {item.linkType === "collection" || item.linkType === "category" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16" />
          <path d="M4 12h16" />
          <path d="M4 18h16" />
        </svg>
      ) : item.linkType === "product" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8h12l-1 12H7L6 8Z" />
          <path d="M9 8a3 3 0 0 1 6 0" />
        </svg>
      ) : item.linkType === "page" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 3h7l4 4v14H7z" />
          <path d="M14 3v5h5" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      )}
    </span>
  );
}

function BrandLink({ settings, initials, onClick }: { settings: { storeName: string; logo: string; headerLogoEnabled: boolean; headerStoreNameEnabled: boolean }; initials: string; onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3 lg:flex-none lg:justify-start">
      {settings.headerLogoEnabled && settings.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={settings.logo} alt={settings.storeName} className="max-h-12 max-w-[130px] shrink-0 object-contain sm:max-w-56" />
      ) : settings.headerLogoEnabled ? (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-xs font-bold text-white sm:h-11 sm:w-11">{initials}</span>
      ) : null}
      {settings.headerStoreNameEnabled ? (
        <span className="hidden min-w-0 sm:block">
          <span className="block truncate text-base font-bold leading-none">{settings.storeName}</span>
        </span>
      ) : null}
    </Link>
  );
}

function PremiumMobileMenuDrawer({
  isOpen,
  onClose,
  settings,
  initials,
  items,
  navigationItems,
  cartCount,
  wishlistCount
}: {
  isOpen: boolean;
  onClose: () => void;
  settings: {
    storeName: string;
    storeTagline: string;
    logo: string;
    headerLogoEnabled: boolean;
    headerStoreNameEnabled: boolean;
    headerSearchEnabled: boolean;
    headerAccountEnabled: boolean;
    headerWishlistEnabled: boolean;
    headerCartEnabled: boolean;
    headerCartLabel: string;
  };
  initials: string;
  items: NavigationItem[];
  navigationItems: NavigationItem[];
  cartCount: number;
  wishlistCount: number;
}) {
  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${isOpen ? "" : "pointer-events-none"}`} role="dialog" aria-modal="true" aria-label="Mobile navigation" aria-hidden={!isOpen}>
      <button
        type="button"
        aria-label="Close menu overlay"
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/45 transition-opacity ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside className={`absolute left-0 top-0 flex h-dvh w-[min(92vw,410px)] flex-col bg-white shadow-2xl transition-transform duration-300 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-4">
          <BrandLink settings={settings} initials={initials} onClick={onClose} />
          <button type="button" aria-label="Close menu" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-950 hover:bg-slate-50">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 px-4 py-4">
          {settings.headerSearchEnabled ? <MobileQuickLink href="/search" label="Search" icon="search" onClick={onClose} /> : null}
          {settings.headerWishlistEnabled ? <MobileQuickLink href="/wishlist" label="Wishlist" icon="heart" count={wishlistCount} onClick={onClose} /> : null}
          {settings.headerAccountEnabled ? <MobileQuickLink href="/account" label="Account" icon="account" onClick={onClose} /> : null}
          {settings.headerCartEnabled ? <MobileQuickLink href="/cart" label={settings.headerCartLabel || "Basket"} icon="basket" count={cartCount} onClick={onClose} /> : null}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="mb-4 rounded-2xl bg-slate-950 px-4 py-4 text-white">
            <p className="text-xs font-bold uppercase text-white/50">Shop by style</p>
            <p className="mt-1 text-lg font-bold">Explore the store</p>
            <p className="mt-1 text-sm leading-5 text-white/70">Collections, pages, and key shopping areas in one clean menu.</p>
          </div>
          <div className="space-y-2">
            {items.map((item) => {
              const children = navigationItems.filter((child) => child.parentId === item._id);
              return (
                <div key={item._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <Link href={navHref(item)} target={item.opensInNewTab ? "_blank" : undefined} rel={item.opensInNewTab ? "noreferrer" : undefined} onClick={onClose} className="flex items-center gap-3 px-4 py-3 text-base font-bold text-slate-950">
                    <NavTypeIcon item={item} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{item.label}</span>
                      <span className="mt-0.5 block truncate text-xs font-semibold text-slate-500">{navDescription(item)}</span>
                    </span>
                    <span className="text-slate-300">-&gt;</span>
                  </Link>
                  {children.length ? (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-2 py-2">
                      {children.map((child) => (
                        <Link key={child._id} href={navHref(child)} target={child.opensInNewTab ? "_blank" : undefined} rel={child.opensInNewTab ? "noreferrer" : undefined} onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white hover:text-slate-950">
                          <NavTypeIcon item={child} compact />
                          <span className="min-w-0 flex-1 truncate">{child.label}</span>
                          <span className="text-slate-300">-&gt;</span>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-slate-200 bg-slate-50 px-4 py-4">
          <p className="text-sm font-bold text-slate-950">{settings.storeName}</p>
          <p className="mt-1 text-sm leading-5 text-slate-500">{settings.storeTagline || "Fashion selected for everyday confidence."}</p>
        </div>
      </aside>
    </div>
  );
}

function MobileQuickLink({ href, label, icon, count, onClick }: { href: string; label: string; icon: "search" | "account" | "heart" | "basket"; count?: number; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-800 transition hover:border-slate-300 hover:bg-white">
      <HeaderActionIcon icon={icon} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {typeof count === "number" && count > 0 ? <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-white">{count}</span> : null}
    </Link>
  );
}

function HeaderActionLink({ href, label, icon, count, className = "inline-flex" }: { href: string; label: string; icon: "search" | "account" | "heart" | "basket"; count?: number; className?: string }) {
  return (
    <Link href={href} aria-label={typeof count === "number" ? `${label}, ${count} item${count === 1 ? "" : "s"}` : label} title={label} className={`group relative h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 sm:h-10 sm:w-10 ${className}`}>
      <HeaderActionIcon icon={icon} />
      {typeof count === "number" && count > 0 ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1 text-[10px] font-black text-white shadow-sm ring-2 ring-white">{count}</span> : null}
      <span className="sr-only">{label}</span>
    </Link>
  );
}

function HeaderActionIcon({ icon }: { icon: "search" | "account" | "heart" | "basket" }) {
  if (icon === "search") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
  }

  if (icon === "account") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    );
  }

  if (icon === "heart") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8a3 3 0 0 1 6 0" />
    </svg>
  );
}

export function StorefrontShell({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f6f7f9] text-slate-950">
      <StorefrontHeader label={label} />
      {children}
      <StorefrontFooter />
    </main>
  );
}
