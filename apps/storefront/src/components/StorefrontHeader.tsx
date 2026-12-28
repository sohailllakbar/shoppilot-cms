import { ltr, t, tn, whatsappLink } from "@shoppilot/shared";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { pageLanguage } from "../lib/language";
import { closedBarCookie, closedBarValue } from "../lib/firstAnswers";
import { navHref, useNavigationLinks, type NavigationItem } from "../lib/navigation";
import { getStorefrontStorageItem, setStorefrontStorageItem, useAnswer, type Category } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { openSearchPanel } from "./searchPanelEvents";
import { AnnouncementBar, type AnnouncementBarItem, type AnnouncementBarSettings } from "@shoppilot/shared/react";
import { renderRouterLink } from "./renderRouterLink";
import { openBag, useCartCount } from "../lib/bagEvents";
import { useStoreLook } from "../lib/look";
import { useSavedIds } from "../lib/wishlist";
import { BrandLink } from "./BrandLink";
import { LanguageLink } from "./LanguageLink";
import { LineIcon, type LineIconName } from "./LineIcon";
import { StorePhoto } from "./StorePhoto";

const isSale = (label: string) => /\bsale\b/i.test(label) || label === t("Sale");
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
    storeName: loadedSettings?.storeName || t("Store"),
    storeTagline: loadedSettings?.storeTagline || label,
    logo: loadedSettings?.logo || "",
    headerLogoEnabled: loadedSettings?.headerLogoEnabled ?? true,
    headerStoreNameEnabled: loadedSettings?.headerStoreNameEnabled ?? true,
    headerSearchEnabled: loadedSettings?.headerSearchEnabled ?? true,
    headerAccountEnabled: loadedSettings?.headerAccountEnabled ?? true,
    headerWishlistEnabled: loadedSettings?.headerWishlistEnabled ?? true,
    headerCartEnabled: loadedSettings?.headerCartEnabled ?? true,
    headerCartLabel: t(loadedSettings?.headerCartLabel || "Bag"),
    storePhone: loadedSettings?.storePhone?.trim() || "",
    whatsapp: whatsappLink(loadedSettings?.socialLinks?.whatsapp ?? "", { currency: loadedSettings?.currency })
  };
  const navigationItems = useNavigationLinks("header");
  const isNameInMiddle = useStoreLook().header === "middle";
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
  const { pathname } = useLocation();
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

  const topItems = navigationItems.filter((item) => !item.parentId);
  const fallbackItems: Array<{ label: string; href: string; target?: string }> = [
    { label: t("Shop"), href: "/products" },
    { label: t("Categories"), href: "/categories" },
    { label: t("Support"), href: "/contact" }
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

  const navigation = <DesktopNavigation items={topItems} navigationItems={navigationItems} fallbackItems={fallbackItems} />;

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-slate-200 bg-page">
        {visibleAnnouncementBar && visibleAnnouncementBar.settings.position !== "below_header" ? (
          <AnnouncementBar
            settings={visibleAnnouncementBar.settings}
            items={visibleAnnouncementBar.items}
            renderLink={renderRouterLink}
            onDismiss={visibleAnnouncementBar.settings.showCloseButton ? dismissAnnouncement : undefined}
          />
        ) : null}
        {/* On a phone the two sides are equally wide, so the name of the store stands in the real middle. */}
        <div className={`mx-auto grid min-h-[3.75rem] max-w-[1500px] grid-cols-[minmax(5.5rem,1fr)_minmax(0,auto)_minmax(5.5rem,1fr)] items-center gap-1 px-2 sm:px-4 lg:gap-6 lg:px-10 ${isNameInMiddle ? "lg:min-h-[4.5rem] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:pt-2" : "lg:min-h-[4.75rem] lg:grid-cols-[auto_minmax(0,1fr)_auto]"}`}>
          <div className={`flex items-center ${isNameInMiddle ? "lg:-ms-3" : "lg:hidden"}`}>
            <button type="button" aria-label={t("Open menu")} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)} className={`grid lg:hidden ${iconButton}`}>
              <LineIcon name="menu" />
            </button>
            {settings.headerSearchEnabled ? <HeaderActionLink href="/search" label={t("Search")} icon="search" onOpen={openSearchPanel} /> : null}
          </div>

          <BrandLink settings={settings} isInMiddle={isNameInMiddle} />

          {isNameInMiddle ? null : navigation}
          <nav aria-label={t("Shortcuts")} className="flex items-center justify-end lg:gap-1">
            {settings.headerSearchEnabled ? <HeaderActionLink href="/search" label={t("Search")} icon="search" className={isNameInMiddle ? "hidden" : "hidden lg:grid"} onOpen={openSearchPanel} /> : null}
            <LanguageLink className="me-1 hidden h-11 items-center px-2 text-[15px] text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 lg:inline-flex" />
            {settings.headerAccountEnabled ? <HeaderActionLink href="/account" label={t("Account")} icon="account" className="hidden md:grid" /> : null}
            {settings.headerWishlistEnabled ? <HeaderActionLink href="/wishlist" label={t("Wishlist")} icon="heart" count={wishlistCount} /> : null}
            {settings.headerCartEnabled ? <HeaderActionLink href="/cart" label={t(settings.headerCartLabel || "Bag")} icon="bag" count={cartCount} onOpen={pathname === "/cart" ? undefined : openBag} /> : null}
          </nav>
        </div>
        {isNameInMiddle ? navigation : null}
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
      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        settings={settings}
        items={mobileNavItems}
        navigationItems={navigationItems}
      />
    </>
  );
}

const iconButton = "h-11 w-11 shrink-0 place-items-center rounded-full text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

/** A thin line grows under the link, and stays under the page that is open. */
const desktopLinkClass = (label: string, active: boolean) =>
  `relative inline-flex h-11 items-center gap-1 whitespace-nowrap text-[15px] after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left rtl:after:origin-right after:bg-current after:transition-transform after:duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${active ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100"} ${isSale(label) ? "text-red-700" : "text-slate-900"}`;

function DesktopNavigation({ items, navigationItems, fallbackItems }: { items: NavigationItem[]; navigationItems: NavigationItem[]; fallbackItems: Array<{ label: string; href: string; target?: string }> }) {
  return (
    <nav aria-label={t("Main")} className="hidden min-w-0 flex-wrap items-center justify-center gap-x-6 lg:flex xl:gap-x-8">
      {items.length ? items.slice(0, 7).map((item) => {
        const children = navigationItems.filter((child) => child.parentId === item._id);
        return (
          <div key={item._id} className="group relative">
            {item.linkType === "dropdown" ? (
              <button type="button" aria-haspopup="true" className={desktopLinkClass(item.label, false)}>
                {t(item.label)}
                {children.length ? <ChevronIcon /> : null}
              </button>
            ) : (
              <NavLink to={navHref(item)} end {...linkTarget(item)} className={({ isActive }) => desktopLinkClass(item.label, isActive)}>
                {t(item.label)}
                {children.length ? <ChevronIcon /> : null}
              </NavLink>
            )}
            {children.length ? <DesktopDropdown childrenItems={children} /> : null}
          </div>
        );
      }) : fallbackItems.map((item) => (
        <NavLink key={item.href} to={item.href} className={({ isActive }) => desktopLinkClass(item.label, isActive)}>
          {t(item.label)}
        </NavLink>
      ))}
    </nav>
  );
}

function DesktopDropdown({ childrenItems }: { childrenItems: NavigationItem[] }) {
  // The padding (not a margin) keeps the menu open while the pointer travels down to it.
  return (
    <div className="invisible absolute left-1/2 top-full z-40 w-60 -translate-x-1/2 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
      <div className="border border-slate-200 bg-page py-2">
        {childrenItems.map((child) => (
          <Link key={child._id} to={navHref(child)} {...linkTarget(child)} className={`block px-5 py-2.5 text-sm transition hover:bg-slate-50 hover:underline hover:underline-offset-4 ${isSale(child.label) ? "text-red-700" : "text-slate-700"}`}>
            {t(child.label)}
          </Link>
        ))}
      </div>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

const menuPhotos = "/api/categories?page=1&limit=6&isActive=true";

function MobileMenu({ isOpen, onClose, settings, items, navigationItems }: { isOpen: boolean; onClose: () => void; settings: HeaderSettings; items: NavigationItem[]; navigationItems: NavigationItem[] }) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Photos only load for somebody who opens the menu.
  const [wasOpen, setWasOpen] = useState(false);
  const categories = useAnswer<{ items?: Category[] }>(menuPhotos)?.items ?? [];
  useDialogFocus(isOpen, panelRef, closeRef, onClose);
  useEffect(() => {
    if (isOpen) setWasOpen(true);
  }, [isOpen]);

  const photoOf = (item: NavigationItem) => (wasOpen && item.linkType === "category" ? categories.find((category) => category.slug === item.linkValue)?.coverImage : "");
  const phone = settings.storePhone.replace(/[^\d+]/g, "");

  // Only closing waits for the slide: a menu that is still hidden cannot take the focus.
  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${isOpen ? "visible" : "pointer-events-none invisible transition-[visibility] duration-300"}`} role="dialog" aria-modal="true" aria-label={t("Menu")} aria-hidden={!isOpen}>
      <button type="button" aria-label={t("Close menu")} tabIndex={-1} onClick={onClose} className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`} />
      <aside ref={panelRef} className={`absolute start-0 top-0 flex h-dvh w-[min(88vw,400px)] flex-col bg-page transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"}`}>
        <div className="flex min-h-[3.75rem] shrink-0 items-center justify-between border-b border-slate-200 ps-5 pe-2">
          <p className="heading truncate text-lg">{settings.storeName}</p>
          <button ref={closeRef} type="button" aria-label={t("Close menu")} onClick={onClose} className={`grid ${iconButton}`}>
            <LineIcon name="close" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <nav aria-label={t("Main")} className="py-2">
            {items.map((item) => {
              const children = navigationItems.filter((child) => child.parentId === item._id);
              const photo = photoOf(item);
              const label = <span className={`text-[17px] ${isSale(item.label) ? "text-red-700" : "text-slate-950"}`}>{t(item.label)}</span>;
              return children.length ? (
                <details key={item._id} className="group">
                  <summary className="flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-3 px-5 [&::-webkit-details-marker]:hidden">
                    {label}
                    <LineIcon name="plus" className="h-5 w-5 text-slate-500 transition-transform duration-200 group-open:rotate-45" />
                  </summary>
                  <div className="pb-3">
                    {item.linkType !== "dropdown" ? <Link to={navHref(item)} {...linkTarget(item)} onClick={onClose} className="flex min-h-11 items-center px-8 text-[15px] text-slate-700">{t("All {label}", { label: item.label })}</Link> : null}
                    {children.map((child) => (
                      <Link key={child._id} to={navHref(child)} {...linkTarget(child)} onClick={onClose} className="flex min-h-11 items-center px-8 text-[15px] text-slate-700">{t(child.label)}</Link>
                    ))}
                  </div>
                </details>
              ) : (
                <Link key={item._id} to={navHref(item)} {...linkTarget(item)} onClick={onClose} className="flex min-h-[3.5rem] items-center justify-between gap-3 px-5 active:bg-slate-50">
                  {label}
                  {photo ? <StorePhoto src={photo} widths={[160]} defaultWidth={160} sizes="44px" alt="" className="h-11 w-11 shrink-0 rounded-thumb bg-slate-100 object-cover object-top" /> : null}
                </Link>
              );
            })}
          </nav>

          <ul className="border-t border-slate-200 py-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {settings.headerAccountEnabled ? <MenuExtra icon="account"><Link to="/account" onClick={onClose} className={menuExtraLink}>{t("Your account")}</Link></MenuExtra> : null}
            <MenuExtra icon="parcel"><Link to="/track-order" onClick={onClose} className={menuExtraLink}>{t("Track your order")}</Link></MenuExtra>
            <MenuExtra icon="mail"><Link to="/contact" onClick={onClose} className={menuExtraLink}>{t("Contact us")}</Link></MenuExtra>
            {settings.whatsapp ? <MenuExtra icon="chat"><a href={settings.whatsapp} target="_blank" rel="noopener noreferrer" className={menuExtraLink}>{t("WhatsApp")}</a></MenuExtra> : null}
            {pageLanguage().other ? <MenuExtra icon="globe"><LanguageLink className={menuExtraLink} /></MenuExtra> : null}
            {phone ? <MenuExtra icon="phone"><a href={`tel:${phone}`} className={menuExtraLink}>{ltr(settings.storePhone)}</a></MenuExtra> : null}
          </ul>
        </div>
      </aside>
    </div>
  );
}

const menuExtraLink = "flex min-h-12 flex-1 items-center";

function MenuExtra({ icon, children }: { icon: LineIconName; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4 px-5 text-[15px] text-slate-700">
      <LineIcon name={icon} className="h-5 w-5 shrink-0 text-slate-500" />
      {children}
    </li>
  );
}

/** `onOpen` opens a panel here instead; opening the link in a new tab still works. */
function HeaderActionLink({ href, label, icon, count, className = "grid", onOpen }: { href: string; label: string; icon: LineIconName; count?: number; className?: string; onOpen?: () => void }) {
  const openPanel = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onOpen || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onOpen();
  };
  return (
    <Link to={href} onClick={openPanel} aria-label={typeof count === "number" ? `${label}, ${tn(count, "{n} item", "{n} items")}` : label} title={label} className={`relative ${iconButton} ${className}`}>
      <LineIcon name={icon} />
      {count ? <span className="absolute end-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[11px] font-semibold leading-none text-on-brand">{count > 99 ? "99+" : count}</span> : null}
    </Link>
  );
}
