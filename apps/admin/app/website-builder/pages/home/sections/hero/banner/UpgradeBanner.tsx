"use client";

import { ArrowRight, Sparkles } from "lucide-react";

/**
 * Shown above the classic Full Banner form. The new editor never replaces the
 * old one on its own: a store keeps its current banner exactly as it is until
 * its owner chooses to upgrade, and even then nothing goes live until they
 * press Publish.
 */
export function BannerUpgradeBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <section aria-label="Upgrade to the new Full Banner" className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <p className="text-sm font-semibold text-white">Try the new Full Banner editor</p>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-zinc-300">
            Give tablets and phones their own banner design, choose whether each screen shows the whole banner or a fixed shape, make the banner a link, add rounded corners or a schedule, and see exactly what visitors will see
            before anything goes live.
          </p>
          <p className="mt-1.5 text-xs leading-5 text-zinc-500">It starts from your current banner, phone banner and link. Your website keeps showing the current banner until you publish the new one — looking around changes nothing.</p>
        </div>
        <button
          type="button"
          onClick={onUpgrade}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          Upgrade to the new Full Banner <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
