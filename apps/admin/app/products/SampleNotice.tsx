import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { refreshData } from "../lib/useData";

/** A new shop is full of samples. They leave together, and the owner's own products stay. */
export function SampleNotice({ samples, own, onGone }: { samples: number; own: number; onGone: () => void }) {
  const toast = useAdminToast();
  const [isBusy, setIsBusy] = useState(false);
  const many = samples === 1 ? "1 sample product" : `${samples} sample products`;

  const takeAway = async () => {
    const stays = own ? `Your own ${own === 1 ? "product stays" : `${own} products stay`}. ` : "You have no products of your own yet, so your store will be empty until you add one. ";
    if (!(await ask({ title: `Take ${many} away?`, text: `${stays}Your pages, categories and look stay too. The samples cannot come back.`, yes: "Take them away", danger: true }))) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<{ removed: number }>("/api/products/samples", { method: "DELETE" });
      toast.success(`${data?.removed ?? 0} samples are gone. You can open your store for orders now, in Settings.`);
      void refreshData("/api/analytics/onboarding");
      onGone();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The samples could not be taken away. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section aria-label="Sample products" className="flex flex-col gap-4 rounded-3xl border border-sky-500/30 bg-sky-500/10 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-strong">{many} show you how a full store looks</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-sky-100">Make one yours: open it, change the photo, name and price, and save. {own ? "" : "Nobody can order a sample. "}When you have your own products, take the rest away.</p>
      </div>
      <button type="button" disabled={isBusy} onClick={() => void takeAway()} className="min-h-12 shrink-0 rounded-2xl border border-sky-400/50 px-5 text-sm font-semibold text-strong transition hover:bg-sky-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:opacity-60">{isBusy ? "Taking them away…" : "Take the samples away"}</button>
    </section>
  );
}

export const SampleBadge = () => <span className="inline-block rounded-full bg-sky-400/15 px-2 py-0.5 align-middle text-xs font-semibold text-sky-300">Sample</span>;
