"use client";

import { useEffect } from "react";

export const leaveQuestion = "You have changes that are not saved. Leave without saving?";

/** Asks before the owner closes the page, or opens another one from a link, with changes that are not saved. */
export function useLeaveWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const { origin, pathname, search } = new URL(link.href);
      // Another site or a full page load is asked about by the browser itself.
      if (origin !== location.origin || (pathname === location.pathname && search === location.search)) return;
      if (window.confirm(leaveQuestion)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [isDirty]);
}
