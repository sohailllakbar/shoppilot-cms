import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

export function CatalogFilterDrawer({ children, activeCount, clearHref }: { children: ReactNode; activeCount: number; clearHref: string }) {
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
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:border-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h16" />
          <path d="M7 12h10" />
          <path d="M10 17h4" />
        </svg>
        <span>Filter</span>
        {activeCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-black text-on-brand">{activeCount}</span> : null}
      </button>
      {isOpen ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Catalog filters">
          <button type="button" aria-label="Close filters" tabIndex={-1} onClick={() => setIsOpen(false)} className="absolute inset-0 bg-slate-950/50" />
          {/* Submitting the filter form closes the drawer. */}
          <div onSubmit={() => setIsOpen(false)} className="absolute inset-y-0 left-0 flex w-[min(92vw,380px)] flex-col overflow-hidden bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3">
              <h2 className="text-lg font-semibold text-slate-950">Filters</h2>
              <button type="button" autoFocus aria-label="Close filter drawer" onClick={() => setIsOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {children}
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-t border-slate-200 p-4">
              <Link to={clearHref} onClick={() => setIsOpen(false)} className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-950">Clear all</Link>
              <button type="submit" form="catalog-filters" className="min-h-12 rounded-full bg-brand px-5 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                Show results
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
