import { t } from "@shoppilot/shared";
import { Outlet, useLocation } from "react-router-dom";
import { useStoreStatus } from "../lib/storefront";
import { useSiteMeta } from "../lib/useDocumentMeta";
import { CheckoutFooter, CheckoutHeader } from "./CheckoutFrame";
import { MiniCart } from "./MiniCart";
import { QuickAddSheet } from "./QuickAddSheet";
import { SearchPanel } from "./SearchPanel";
import { OrdersPausedBar, StoreClosed } from "./StoreClosed";
import { StorefrontFooter } from "./StorefrontFooter";
import { StorefrontHeader } from "./StorefrontHeader";
import { Tracking } from "./Tracking";

/**
 * Persistent chrome for every storefront route except /health (a bare
 * uptime-check page with no header/footer — see router.tsx). Mounted once by
 * the router as a layout route wrapping <Outlet/>, so the header and footer
 * render exactly once per app session instead of remounting — and
 * re-fetching /api/settings, /api/navigation, /api/cms/announcement-bar all
 * over again — on every single navigation, which is what every page
 * rendering its own <StorefrontHeader/>/<StorefrontShell/> caused before.
 *
 * The <main> landmark (and its base background/text color) also moves here
 * so there's exactly one per page instead of one per route component; a page
 * that needs a different background sets it on its own top-level element,
 * which now nests inside this <main> rather than replacing it.
 */
export function StorefrontLayout() {
  useSiteMeta();
  const status = useStoreStatus();
  const isCheckout = useLocation().pathname === "/checkout";
  if (status.state === "closed") return <StoreClosed settings={status.settings} message={status.message} />;

  // The footer stays at the bottom of the screen, also under a short page.
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-control focus:bg-brand focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-on-brand"
      >
        {t("Skip to main content")}
      </a>
      {status.state === "paused" ? <OrdersPausedBar message={status.message} /> : null}
      {/* Before the page itself, so a page is reported before the product on it. */}
      <Tracking settings={status.settings} />
      {/* Whoever is paying needs the way back to the bag, and nothing else that leads away. */}
      {isCheckout ? <CheckoutHeader settings={status.settings} /> : <StorefrontHeader />}
      <main id="main-content" tabIndex={-1} className="flex-1 bg-page text-slate-950 outline-none">
        <Outlet />
      </main>
      {isCheckout ? <CheckoutFooter settings={status.settings} /> : <StorefrontFooter />}
      <MiniCart />
      <QuickAddSheet />
      <SearchPanel />
    </div>
  );
}
