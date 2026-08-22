import { Outlet } from "react-router-dom";
import { StorefrontFooter } from "./StorefrontFooter";
import { StorefrontHeader } from "./StorefrontHeader";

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
  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen bg-[#f6f7f9] text-slate-950">
        <Outlet />
      </main>
      <StorefrontFooter />
    </>
  );
}
