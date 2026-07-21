"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export function CatalogFilterDrawer({ children, activeCount }: { children: ReactNode; activeCount: number }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-950 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 lg:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h16" />
          <path d="M7 12h10" />
          <path d="M10 17h4" />
        </svg>
        <span>Filters</span>
        {activeCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-slate-950 px-1.5 text-[11px] font-black text-white">{activeCount}</span> : null}
      </button>
      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Catalog filters">
          <button type="button" aria-label="Close filters" onClick={() => setIsOpen(false)} className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" />
          <div className="absolute inset-y-0 left-0 flex w-[min(94vw,420px)] flex-col overflow-hidden rounded-r-[2rem] bg-[#f6f7f9] shadow-2xl">
            <div className="border-b border-slate-200 bg-white px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Refine</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-slate-950">Catalog filters</h2>
                </div>
                <button type="button" aria-label="Close filter drawer" onClick={() => setIsOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6 6 18" />
                    <path d="M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-sm font-semibold text-slate-600">Active filters</p>
                <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-black text-white">{activeCount || 0}</span>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-[1.5rem] border border-white bg-white p-4 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                {children}
              </div>
            </div>
            <div className="border-t border-slate-200 bg-white p-4">
              <button type="button" onClick={() => setIsOpen(false)} className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-slate-950 px-5 text-sm font-black text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                Show results
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
