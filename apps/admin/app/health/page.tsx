export default function HealthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <section className="w-full max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-2xl">
          ✓
        </div>
        <p className="font-admin-mono mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">System Health</p>
        <h1 className="font-admin-heading mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">ShopPilot Admin OK</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-400">
          The admin health page is reachable and responding normally.
        </p>
      </section>
    </main>
  );
}
