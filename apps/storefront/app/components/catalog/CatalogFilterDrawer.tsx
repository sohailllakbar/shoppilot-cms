"use client";

import type { ReactNode } from "react";
import { useState } from "react";

export function CatalogFilterDrawer({ children, activeCount }: { children: ReactNode; activeCount: number }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 shadow-sm transition hover:border-slate-950 lg:hidden"
      >
        Filters{activeCount ? ` (${activeCount})` : ""}
      </button>
      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Catalog filters">
          <button type="button" aria-label="Close filters" onClick={() => setIsOpen(false)} className="absolute inset-0 bg-slate-950/40" />
          <div className="absolute inset-y-0 left-0 flex w-[min(92vw,390px)] flex-col overflow-hidden rounded-r-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Refine</p>
                <h2 className="text-lg font-semibold text-slate-950">Catalog filters</h2>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-xl text-slate-700">
                x
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
