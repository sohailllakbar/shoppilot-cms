import { whatsappLink } from "@shoppilot/shared";
import { Link, NavLink } from "react-router-dom";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { closedBarCookie, closedBarValue } from "../lib/firstAnswers";
import { navHref, useNavigationLinks, type NavigationItem } from "../lib/navigation";
import { getStorefrontStorageItem, setStorefrontStorageItem, useAnswer } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { openSearchPanel } from "./searchPanelEvents";
import { AnnouncementBar, type AnnouncementBarItem, type AnnouncementBarSettings } from "@shoppilot/shared/react";
import { renderRouterLink } from "./renderRouterLink";
import { useCartCount } from "./CartActionLink";
import { useSavedIds } from "../lib/wishlist";
import { logoSource } from "./StorePhoto";

const isSale = (label: string) => /\bsale\b/i.test(label);
const linkTarget = (item: NavigationItem) => (item.opensInNewTab ? { target: "_blank", rel: "noreferrer" } : {});

type HeaderSettings = {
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
  storePhone: string;
  whatsapp: string;
};

export function StorefrontHeader({ label = "Storefront" }: { label?: string }) {
  const loadedSettings = useAnswer<{ settings?: Partial<Omit<HeaderSettings, "whatsapp">> & { currency?: string; socialLinks?: { whatsapp?: string } } }>("/api/settings")?.settings;
  const settings: HeaderSettings = {
    storeName: loadedSettings?.storeName || "Store",
    storeTagline: loadedSettings?.storeTagline || label,
    logo: loadedSettings?.logo || "",
    headerLogoEnabled: loadedSettings?.headerLogoEnabled ?? true,
    headerStoreNameEnabled: loadedSettings?.headerStoreNameEnabled ?? true,
    headerSearchEnabled: loadedSettings?.headerSearchEnabled ?? true,
    headerAccountEnabled: loadedSettings?.headerAccountEnabled ?? true,
    headerWishlistEnabled: loadedSettings?.headerWishlistEnabled ?? true,
    headerCartEnabled: loadedSettings?.headerCartEnabled ?? true,
    headerCartLabel: loadedSettings?.headerCartLabel || "Bag",
    storePhone: loadedSettings?.storePhone?.trim() || "",
    whatsapp: whatsappLink(loadedSettings?.socialLinks?.whatsapp ?? "", { currency: loadedSettings?.currency })
  };
  const navigationItems = useNavigationLinks("header");
  const { settings: barSettings, items: barItems } = useAnswer<{ settings?: AnnouncementBarSettings; items?: AnnouncementBarItem[] }>("/api/cms/announcement-bar") ?? {};
  const announcementBar = barSettings && barItems ? { settings: barSettings, items: barItems } : null;
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // Bars that stay on the screen stand right under the header, with or without the announcement.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const watcher = new ResizeObserver(() => document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`));
    watcher.observe(header);
    return () => watcher.disconnect();
  }, []);

  const cartCount = useCartCount();
  const wishlistCount = useSavedIds().length;

  const announcementDismissKey = announcementBar?.items.length ? `shoppilot_announcement_dismissed:${closedBarValue(announcementBar.items)}` : "";

  useEffect(() => {
    if (!announcementDismissKey || !announcementBar?.settings.showCloseButton || !announcementBar.settings.rememberClose) {
      setAnnouncementDismissed(false);
      return;
    }

    try {
      const dismissed = getStorefrontStorageItem(announcementDismissKey);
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
        setStorefrontStorageItem(announcementDismissKey, "true");
        // The store's server reads this one, so a closed bar is not drawn again on the next visit.
        document.cookie = `${closedBarCookie}=${closedBarValue(announcementBar.items)}; path=/; max-age=31536000; samesite=lax`;
      } catch {
        // ignore
      }
    }
    setAnnouncementDismissed(true);
  };

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur">
        {visibleAnnouncementBar && visibleAnnouncementBar.settings.position !== "below_header" ? (
          <AnnouncementBar
            settings={visibleAnnouncementBar.settings}
            items={visibleAnnouncementBar.items}
            renderLink={renderRouterLink}
            onDismiss={visibleAnnouncementBar.settings.showCloseButton ? dismissAnnouncement : undefined}
          />
        ) : null}
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-10">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-950 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          </button>

          <BrandLink settings={settings} initials={initials} />

          <DesktopNavigation items={topItems} navigationItems={navigationItems} fallbackItems={fallbackItems} />
          <nav aria-label="Shortcuts" className="flex shrink-0 items-center sm:gap-1">
            {settings.headerSearchEnabled ? <HeaderActionLink href="/search" label="Search" icon="search" className="hidden min-[360px]:inline-flex" onOpen={openSearchPanel} /> : null}
            {settings.headerWishlistEnabled ? <HeaderActionLink href="/wishlist" label="Wishlist" icon="heart" count={wishlistCount} className="hidden min-[430px]:inline-flex" /> : null}
            {settings.headerAccountEnabled ? <HeaderActionLink href="/account" label="Account" icon="account" className="hidden md:inline-flex" /> : null}
            {settings.headerCartEnabled ? <HeaderActionLink href="/cart" label={settings.headerCartLabel || "Bag"} icon="basket" count={cartCount} /> : null}
          </nav>
        </div>
        {visibleAnnouncementBar && visibleAnnouncementBar.settings.position === "below_header" ? (
          <AnnouncementBar
            settings={visibleAnnouncementBar.settings}
            items={visibleAnnouncementBar.items}
            renderLink={renderRouterLink}
            onDismiss={visibleAnnouncementBar.settings.showCloseButton ? dismissAnnouncement : undefined}
          />
        ) : null}
      </header>
      {/* Not inside the header: its blur would shrink this full-screen window to the height of the header. */}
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
    </>
  );
}

const desktopLinkClass = (label: string, active: boolean) =>
  `inline-flex h-11 items-center gap-1 whitespace-nowrap border-b-2 px-2 text-[13px] font-semibold uppercase tracking-[0.06em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 xl:px-3 ${active ? "border-slate-950" : "border-transparent hover:border-slate-950"} ${isSale(label) ? "text-red-600" : "text-slate-800"}`;

function DesktopNavigation({ items, navigationItems, fallbackItems }: { items: NavigationItem[]; navigationItems: NavigationItem[]; fallbackItems: Array<{ label: string; href: string; target?: string }> }) {
  return (
    <nav aria-label="Main" className="hidden min-w-0 flex-1 flex-wrap items-center justify-center px-2 lg:flex">
      {items.length ? items.slice(0, 7).map((item) => {
        const children = navigationItems.filter((child) => child.parentId === item._id);
        return (
          <div key={item._id} className="group relative">
            {item.linkType === "dropdown" ? (
              <button type="button" aria-haspopup="true" className={desktopLinkClass(item.label, false)}>
                {item.label}
                {children.length ? <ChevronIcon /> : null}
              </button>
            ) : (
              <NavLink to={navHref(item)} end {...linkTarget(item)} className={({ isActive }) => desktopLinkClass(item.label, isActive)}>
                {item.label}
                {children.length ? <ChevronIcon /> : null}
              </NavLink>
            )}
            {children.length ? <DesktopDropdown childrenItems={children} /> : null}
          </div>
        );
      }) : fallbackItems.map((item) => (
        <NavLink key={item.href} to={item.href} className={({ isActive }) => desktopLinkClass(item.label, isActive)}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function DesktopDropdown({ childrenItems }: { childrenItems: NavigationItem[] }) {
  // The padding (not a margin) keeps the menu open while the pointer travels down to it.
  return (
    <div className="invisible absolute left-1/2 top-full z-40 w-60 -translate-x-1/2 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
      <div className="border border-slate-200 bg-white py-2 shadow-xl shadow-slate-950/10">
        {childrenItems.map((child) => (
          <Link key={child._id} to={navHref(child)} {...linkTarget(child)} className={`block px-5 py-2.5 text-sm transition hover:bg-slate-50 hover:underline hover:underline-offset-4 ${isSale(child.label) ? "text-red-600" : "text-slate-700"}`}>
            {child.label}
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

function BrandLink({ settings, initials, onClick }: { settings: { storeName: string; logo: string; headerLogoEnabled: boolean; headerStoreNameEnabled: boolean }; initials: string; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3 lg:flex-none lg:justify-start">
      {settings.headerLogoEnabled && settings.logo ? (
        <img src={logoSource(settings.logo)} alt={settings.storeName} className="max-h-12 max-w-[130px] shrink-0 object-contain sm:max-w-56" />
      ) : settings.headerLogoEnabled ? (
        <span className={`${settings.headerStoreNameEnabled ? "hidden sm:flex" : "flex"} h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-bold text-on-brand sm:h-11 sm:w-11`}>{initials}</span>
      ) : null}
      {settings.headerStoreNameEnabled ? (
        <span className={`min-w-0 ${settings.logo && settings.headerLogoEnabled ? "hidden sm:block" : "block"}`}>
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
  settings: HeaderSettings;
  initials: string;
  items: NavigationItem[];
  navigationItems: NavigationItem[];
  cartCount: number;
  wishlistCount: number;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(isOpen, panelRef, closeRef, onClose);

  // Only closing waits for the slide: a menu that is still hidden cannot take the focus.
  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${isOpen ? "visible" : "invisible pointer-events-none transition-[visibility] duration-300"}`} role="dialog" aria-modal="true" aria-label="Mobile navigation" aria-hidden={!isOpen}>
      <button
        type="button"
        aria-label="Close menu overlay"
        tabIndex={-1}
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/45 transition-opacity ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside ref={panelRef} className={`absolute left-0 top-0 flex h-dvh w-[min(92vw,410px)] flex-col bg-white shadow-2xl transition-transform duration-300 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-4">
          <BrandLink settings={settings} initials={initials} onClick={onClose} />
          <button ref={closeRef} type="button" aria-label="Close menu" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-950 hover:bg-slate-50">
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
          {settings.headerCartEnabled ? <MobileQuickLink href="/cart" label={settings.headerCartLabel || "Bag"} icon="basket" count={cartCount} onClick={onClose} /> : null}
        </div>

        <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
          {items.map((item) => {
            const children = navigationItems.filter((child) => child.parentId === item._id);
            const textClass = `text-[15px] font-semibold uppercase tracking-[0.06em] ${isSale(item.label) ? "text-red-600" : "text-slate-900"}`;
            return children.length ? (
              <details key={item._id} className="group border-b border-slate-100">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5">
                  <span className={textClass}>{item.label}</span>
                  <span aria-hidden="true" className="text-2xl font-light text-slate-500 transition-transform group-open:rotate-45">+</span>
                </summary>
                <div className="bg-slate-50 py-1">
                  {item.linkType !== "dropdown" ? (
                    <Link to={navHref(item)} {...linkTarget(item)} onClick={onClose} className="flex min-h-11 items-center px-8 text-sm text-slate-700">All {item.label}</Link>
                  ) : null}
                  {children.map((child) => (
                    <Link key={child._id} to={navHref(child)} {...linkTarget(child)} onClick={onClose} className="flex min-h-11 items-center px-8 text-sm text-slate-700">{child.label}</Link>
                  ))}
                </div>
              </details>
            ) : (
              <Link key={item._id} to={navHref(item)} {...linkTarget(item)} onClick={onClose} className="flex min-h-14 items-center border-b border-slate-100 px-5">
                <span className={textClass}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="grid grid-cols-2 gap-x-4 border-t border-slate-200 bg-slate-50 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm font-semibold text-slate-800">
          <Link to="/track-order" onClick={onClose} className="flex min-h-11 items-center">Track your order</Link>
          <Link to="/contact" onClick={onClose} className="flex min-h-11 items-center">Contact us</Link>
          {settings.whatsapp ? <a href={settings.whatsapp} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center">WhatsApp</a> : null}
          {settings.storePhone ? <a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center">{settings.storePhone}</a> : null}
        </div>
      </aside>
    </div>
  );
}

function MobileQuickLink({ href, label, icon, count, onClick }: { href: string; label: string; icon: "search" | "account" | "heart" | "basket"; count?: number; onClick: () => void }) {
  return (
    <Link to={href} onClick={onClick} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-800 transition hover:border-slate-300 hover:bg-white">
      <HeaderActionIcon icon={icon} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {typeof count === "number" && count > 0 ? <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-on-brand">{count}</span> : null}
    </Link>
  );
}

/** `onOpen` opens a panel here instead; opening the link in a new tab still works. */
function HeaderActionLink({ href, label, icon, count, className = "inline-flex", onOpen }: { href: string; label: string; icon: "search" | "account" | "heart" | "basket"; count?: number; className?: string; onOpen?: () => void }) {
  const openPanel = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onOpen || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onOpen();
  };
  return (
    <Link to={href} onClick={openPanel} aria-label={typeof count === "number" ? `${label}, ${count} item${count === 1 ? "" : "s"}` : label} title={label} className={`relative h-11 w-11 items-center justify-center rounded-full text-slate-900 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${className}`}>
      <HeaderActionIcon icon={icon} />
      {typeof count === "number" && count > 0 ? <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-on-brand ring-2 ring-white">{count}</span> : null}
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
