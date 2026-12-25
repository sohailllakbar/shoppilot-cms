import { useState } from "react";

/** Opens the phone's own share window (WhatsApp, messages, …). Without one, it copies the address. */
export function ShareButton({ name }: { name: string }) {
  const [answer, setAnswer] = useState("");

  const share = async () => {
    setAnswer("");
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setAnswer("Link copied");
    } catch (cause) {
      // Closing the share window is not a problem to talk about.
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setAnswer("Please copy the address of this page.");
    }
  };

  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" onClick={() => void share()} aria-label={`Share ${name}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-slate-700 transition hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V4m0 0L8 8m4-4 4 4" />
          <path d="M6 12H5v8h14v-8h-1" />
        </svg>
        Share
      </button>
      <span role="status" className="text-sm text-slate-600">{answer}</span>
    </span>
  );
}
