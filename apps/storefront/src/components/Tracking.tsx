import { readTrackingIds } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getStorefrontStorageItem, setStorefrontStorageItem, type SiteSettings } from "../lib/storefront";
import { refusesTracking, startTracking, stopTracking, trackPage, wantsTracking } from "../lib/tracking";

const answerKey = "shoppilot_ads_answer";

/** Reports pages for the owner's ads, and first asks the shopper when the owner wants that. */
export function Tracking({ settings }: { settings: SiteSettings }) {
  const { pathname } = useLocation();
  const [isAsking, setIsAsking] = useState(false);
  const isKnown = Object.keys(settings).length > 0;

  useEffect(() => {
    if (!isKnown) return;
    const answer = getStorefrontStorageItem(answerKey);
    if (!wantsTracking(settings) || refusesTracking() || (settings.askBeforeTracking && answer === "no")) stopTracking();
    else if (!settings.askBeforeTracking || answer === "yes") startTracking(settings);
    else setIsAsking(true);
  }, [isKnown, settings]);

  useEffect(() => trackPage(pathname), [pathname]);

  if (!isAsking) return null;

  const answer = (isAllowed: boolean) => {
    setStorefrontStorageItem(answerKey, isAllowed ? "yes" : "no");
    setIsAsking(false);
    if (isAllowed) startTracking(settings);
    else stopTracking();
  };
  const ids = readTrackingIds(settings);
  const companies = [...(ids.metaPixelId ? ["Facebook", "Instagram"] : []), ...(ids.tiktokPixelId ? ["TikTok"] : []), ...(ids.googleAnalyticsId ? ["Google"] : [])];
  const names = [companies.slice(0, -1).join(", "), companies.at(-1)].filter(Boolean).join(" and ");
  const button = "min-h-11 flex-1 rounded-full border px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 sm:flex-none";

  return (
    <section aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-[55] mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-4 text-slate-950 shadow-[0_12px_40px_rgba(15,23,42,0.18)] sm:p-5">
      <p className="text-sm leading-6">
        May we use cookies to see which of our ads help you find us? They come from {names}. The shop works the same without them.
        {settings.privacyPolicyUrl ? <a href={settings.privacyPolicyUrl} className="ml-1 font-semibold underline underline-offset-4">Privacy policy</a> : null}
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => answer(false)} className={`${button} border-slate-300 hover:border-slate-950`}>No, thanks</button>
        <button type="button" onClick={() => answer(true)} className={`${button} border-slate-300 hover:border-slate-950`}>Yes, that is fine</button>
      </div>
    </section>
  );
}
