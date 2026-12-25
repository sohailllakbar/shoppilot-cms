"use client";

import { useEffect } from "react";
import { ask, type Question } from "../components/AskWindow";

export const leaveQuestion: Question = {
  title: "Leave without saving?",
  text: "You have changes that are not saved yet. If you leave now, they are lost.",
  yes: "Leave",
  no: "Stay here",
  danger: true
};

export const discardQuestion: Question = {
  title: "Remove your changes?",
  text: "Everything goes back to what was saved last. You cannot undo this.",
  yes: "Remove changes",
  no: "Keep them",
  danger: true
};

/** Asks before the owner closes the page, or opens another one from a link, with changes that are not saved. */
export function useLeaveWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    let allowedLink: HTMLAnchorElement | null = null;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link === allowedLink || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const { origin, pathname, search } = new URL(link.href);
      // Another site or a full page load is asked about by the browser itself.
      if (origin !== location.origin || (pathname === location.pathname && search === location.search)) return;
      event.preventDefault();
      event.stopPropagation();
      void ask(leaveQuestion).then((yes) => {
        if (!yes) return;
        // The same click again, and this time it may pass.
        allowedLink = link;
        link.click();
        allowedLink = null;
      });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [isDirty]);
}
