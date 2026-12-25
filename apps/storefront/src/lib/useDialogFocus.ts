import { useEffect, useRef, type RefObject } from "react";

/**
 * While a dialog is open: stops the page behind it scrolling, keeps keyboard focus inside,
 * closes on Escape, and puts focus back where it was afterwards.
 */
export function useDialogFocus(open: boolean, panelRef: RefObject<HTMLElement | null>, firstFocusRef: RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstFocusRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), summary, select, textarea, input:not([type=hidden])")]
        .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (!panelRef.current.contains(document.activeElement)) {
        // Lost, for example because the button that had it was switched off.
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      // The page must stay where it was, even when that button sits in the header.
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open, panelRef, firstFocusRef]);
}
