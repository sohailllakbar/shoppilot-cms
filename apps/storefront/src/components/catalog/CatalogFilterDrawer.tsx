import { t } from "@shoppilot/shared";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { useDialogFocus } from "../../lib/useDialogFocus";

export function CatalogFilterDrawer({ children, activeCount, clearHref }: { children: ReactNode; activeCount: number; clearHref: string }) {
  const [isOpen, setIsOpen] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(isOpen, panelRef, closeRef, () => setIsOpen(false));

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        className="-ms-1 inline-flex min-h-11 items-center gap-2.5 rounded-control px-1 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h16" />
          <path d="M7 12h10" />
          <path d="M10 17h4" />
        </svg>
        <span>{t("Filter")}</span>
        {activeCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-on-brand">{activeCount}</span> : null}
      </button>
      {/* Outside the bar that holds the button: inside it, the header of the shop would cover the title. */}
      {isOpen ? createPortal(
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t("Filter the products")}>
          <button type="button" aria-label={t("Close filters")} tabIndex={-1} onClick={() => setIsOpen(false)} className="absolute inset-0 bg-slate-950/50" />
          {/* Submitting the filter form closes the drawer. */}
          <div ref={panelRef} onSubmit={() => setIsOpen(false)} className="absolute inset-y-0 start-0 flex w-[min(92vw,380px)] flex-col overflow-hidden bg-page shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3">
              <h2 className="heading text-xl text-slate-950">{t("Filter")}</h2>
              <button ref={closeRef} type="button" aria-label={t("Close the filters")} onClick={() => setIsOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {children}
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-t border-slate-200 p-4">
              <Link to={clearHref} onClick={() => setIsOpen(false)} className="btn btn-outline">{t("Clear all")}</Link>
              <button type="submit" form="catalog-filters" className="btn btn-primary">
                {t("Show results")}
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}
    </>
  );
}
