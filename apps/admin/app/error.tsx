"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page in the dashboard crashes, so the owner gets a way forward instead of a blank screen. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-950 px-4 py-16 text-center">
      <div className="max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-amber-400">Something went wrong</p>
        <h1 className="mt-3 text-2xl font-semibold text-white">This page hit a problem</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">Your saved work is safe. Try again, or go back to the dashboard. If it keeps happening, refresh the page.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={reset} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Try again</button>
          <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500">Go to dashboard</Link>
        </div>
      </div>
    </main>
  );
}
