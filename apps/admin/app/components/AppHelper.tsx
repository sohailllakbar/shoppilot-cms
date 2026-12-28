"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setInstallOffer } from "../lib/phoneNews";

/** Starts the helper beside the admin (public/sw.js), and goes where somebody tapped on a piece of news. */
export function AppHelper() {
  const link = useRef<HTMLAnchorElement>(null);
  const [goal, setGoal] = useState<{ path: string } | null>(null);

  useEffect(() => {
    const keepOffer = (event: Event) => {
      event.preventDefault();
      setInstallOffer(event as Parameters<typeof setInstallOffer>[0]);
    };
    const forgetOffer = () => setInstallOffer(null);
    window.addEventListener("beforeinstallprompt", keepOffer);
    window.addEventListener("appinstalled", forgetOffer);

    const helper = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    const open = ({ data }: MessageEvent) => {
      if (data?.type === "shoppilot-open" && /^\/(?![/\\])/.test(data.path)) setGoal({ path: data.path });
    };
    helper?.addEventListener("message", open);
    // Without it everything still works, only without news on the phone.
    void helper?.register("/sw.js").catch(() => undefined);
    return () => {
      window.removeEventListener("beforeinstallprompt", keepOffer);
      window.removeEventListener("appinstalled", forgetOffer);
      helper?.removeEventListener("message", open);
    };
  }, []);

  // A real click on a real link: a form with changes that are not saved asks first, as always.
  useEffect(() => {
    if (goal) link.current?.click();
  }, [goal]);

  return <Link ref={link} href={goal?.path ?? "/notifications"} prefetch={false} hidden tabIndex={-1} aria-hidden="true" />;
}
