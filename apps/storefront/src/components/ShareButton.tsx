import { t } from "@shoppilot/shared";
import { useState } from "react";
import { pageAddress } from "../lib/language";

/** Opens the phone's own share window (WhatsApp, messages, …). Without one, it copies the address. */
export function ShareButton({ name, path, label = t("Share") }: { name: string; /** Another page than this one. */ path?: string; label?: string }) {
  const [answer, setAnswer] = useState("");

  const share = async () => {
    setAnswer("");
    const url = `${window.location.origin}${path ? pageAddress(path) : window.location.pathname}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setAnswer(t("Link copied"));
    } catch (cause) {
      // Closing the share window is not a problem to talk about.
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setAnswer(t("Please copy the address of this page."));
    }
  };

  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" onClick={() => void share()} aria-label={t("Share {name}", { name })} className="link-quiet">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V4m0 0L8 8m4-4 4 4" />
          <path d="M6 12H5v8h14v-8h-1" />
        </svg>
        {label}
      </button>
      <span role="status" className="text-sm text-slate-600">{answer}</span>
    </span>
  );
}
