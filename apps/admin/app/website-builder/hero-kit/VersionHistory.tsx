"use client";

import { History, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { getApiErrorMessage } from "../../lib/api";
import { writeDate } from "../../lib/local";
import { buttonClass } from "./controls";

/** One past published version of a hero layout. */
export type HeroVersion<TConfig = unknown> = {
  id: string;
  publishedAt: string;
  publishedBy: string | null;
  /** True for the version that is live right now. */
  isCurrent: boolean;
  config: TConfig;
};

const formatWhen = (iso: string) =>
  writeDate(iso, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/**
 * The last published versions of this hero. Restoring one loads it into the
 * draft for review; the live website only changes when the merchant publishes.
 */
export function VersionHistory<TConfig>({
  busy,
  fetchVersions,
  describe,
  onRestore,
  onClose
}: {
  busy: boolean;
  fetchVersions: () => Promise<HeroVersion<TConfig>[]>;
  /** A headline and photo to recognise a version by. */
  describe: (config: TConfig) => { title: string; photo?: string | null };
  onRestore: (version: HeroVersion<TConfig>) => void;
  onClose: () => void;
}) {
  const [versions, setVersions] = useState<HeroVersion<TConfig>[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchVersions()
      .then((list) => !cancelled && setVersions(list))
      .catch((caught: unknown) => !cancelled && setError(getApiErrorMessage(caught, "The history couldn't be loaded.")));
    return () => {
      cancelled = true;
    };
    // `fetchVersions` is stable for the panel's lifetime.
  }, []);

  return (
    <div role="dialog" aria-label="Published versions" className="absolute right-0 top-full z-30 mt-1 w-[360px] max-w-[92vw] overflow-hidden max-sm:fixed max-sm:inset-x-3 max-sm:top-20 max-sm:w-auto max-sm:max-w-none rounded-md border border-zinc-700 bg-zinc-900 shadow-xl">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-strong">
          <History className="h-3.5 w-3.5 text-emerald-400" /> Published versions
        </p>
        <button type="button" onClick={onClose} className="text-[11px] text-zinc-400 hover:text-strong">
          Close
        </button>
      </div>
      <div className="max-h-[360px] overflow-y-auto">
        {error ? <p className="px-3 py-3 text-xs text-red-300">{error}</p> : null}
        {!versions && !error ? (
          <p className="flex items-center gap-2 px-3 py-4 text-xs text-zinc-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
          </p>
        ) : null}
        {versions && versions.length === 0 ? <p className="px-3 py-4 text-xs text-zinc-400">Nothing yet. Each time you publish, that version is kept here so you can go back to it.</p> : null}
        {versions?.map((version) => {
          const { title, photo } = describe(version.config);
          return (
            <div key={version.id} className="flex items-center gap-3 border-b border-zinc-800 px-3 py-2.5 last:border-b-0">
              <div className="h-11 w-16 shrink-0 overflow-hidden rounded bg-zinc-800">
                {photo ? <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-100">{title || "Untitled hero"}</p>
                <p className="text-[11px] text-zinc-500">
                  {formatWhen(version.publishedAt)}
                  {version.isCurrent ? <span className="ml-1.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">Live now</span> : null}
                </p>
              </div>
              <button type="button" className={buttonClass} disabled={busy || version.isCurrent} onClick={() => onRestore(version)} title="Loads this version into your draft. Your live website doesn't change until you publish.">
                <RotateCcw className="h-3.5 w-3.5" /> Restore
              </button>
            </div>
          );
        })}
      </div>
      <p className="border-t border-zinc-800 px-3 py-2 text-[10px] leading-4 text-zinc-500">Restoring replaces your current draft. Your live website only changes when you publish.</p>
    </div>
  );
}
