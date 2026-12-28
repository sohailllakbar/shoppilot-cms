import { t } from "@shoppilot/shared";
import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogFocus } from "../lib/useDialogFocus";

/** A bottom sheet on phones, a window on larger screens. */
export function Sheet({ title, width = "sm:max-w-[720px]", onClose, children }: { title: string; width?: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(true, panelRef, closeRef, onClose);

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`quick-add-panel relative flex max-h-[88dvh] w-full flex-col bg-page text-slate-950 ${width}`}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 py-2 ps-4 pe-2 sm:ps-7">
          <h2 id={titleId} className="heading text-xl">{title}</h2>
          <button ref={closeRef} type="button" aria-label={t("Close")} onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-7">{children}</div>
      </div>
    </div>,
    document.body
  );
}
