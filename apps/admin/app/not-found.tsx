import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-zinc-950 px-4 py-16 text-center">
      <div className="max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">404</p>
        <h1 className="mt-3 text-2xl font-semibold text-white">That page doesn&apos;t exist</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">The link may be old or mistyped.</p>
        <Link href="/dashboard" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Go to dashboard</Link>
      </div>
    </main>
  );
}
