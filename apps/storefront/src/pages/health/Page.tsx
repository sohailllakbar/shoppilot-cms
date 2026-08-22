export default function HealthPage() {
  const checks = ["Storefront app", "Routing layer", "UI shell"];

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-6 text-slate-950 sm:px-6 sm:py-10 lg:px-10">
      <section className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl items-center justify-center sm:min-h-[calc(100vh-5rem)]">
        <div className="w-full overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
          <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.14)]" />
                Online
              </div>

              <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">Storefront Health OK</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                The storefront route is responding and ready to serve the customer shopping experience.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {checks.map((check) => (
                  <div key={check} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-950">{check}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">Operational</p>
                  </div>
                ))}
              </div>
            </div>

            <aside className="border-t border-slate-100 bg-slate-950 p-6 text-white sm:p-8 lg:border-l lg:border-t-0">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-white/45">Status</p>
              <div className="mt-5 rounded-3xl border border-white/10 bg-white/10 p-5">
                <p className="text-5xl font-semibold tracking-[-0.05em]">200</p>
                <p className="mt-2 text-sm font-semibold text-white/65">Successful response</p>
              </div>
              <div className="mt-5 space-y-3">
                {["Stable layout", "Responsive screen", "No data required"].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-bold text-white/75">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    {item}
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
