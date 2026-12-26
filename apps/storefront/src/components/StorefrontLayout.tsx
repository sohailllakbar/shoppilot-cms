import { Outlet } from "react-router-dom";
import { useStoreStatus } from "../lib/storefront";
import { useSiteMeta } from "../lib/useDocumentMeta";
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
  if (status.state === "closed") return <StoreClosed settings={status.settings} message={status.message} />;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-on-brand focus:shadow-xl"
      >
        Skip to main content
      </a>
      {status.state === "paused" ? <OrdersPausedBar message={status.message} /> : null}
      {/* Before the page itself, so a page is reported before the product on it. */}
      <Tracking settings={status.settings} />
      <StorefrontHeader />
      <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#f6f7f9] text-slate-950 outline-none">
        <Outlet />
      </main>
      <StorefrontFooter />
      <MiniCart />
      <QuickAddSheet />
      <SearchPanel />
    </>
  );
}
