import { StorefrontShell } from "../components/StorefrontHeader";

export default function Loading() {
  const productSkeletons = Array.from({ length: 12 });
  const filterGroups = ["Categories", "Availability", "Price", "Color", "Size"];

  return (
    <StorefrontShell label="Products">
      <section className="bg-[#f6f7f9] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)]">
            <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="p-6 sm:p-8 lg:p-10">
                <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                <div className="mt-5 h-12 w-full max-w-xl animate-pulse rounded-2xl bg-slate-200 sm:h-16" />
                <div className="mt-3 h-12 w-3/4 max-w-lg animate-pulse rounded-2xl bg-slate-100 sm:h-16" />
                <div className="mt-6 space-y-3">
                  <div className="h-3 w-full max-w-2xl animate-pulse rounded-full bg-slate-100" />
                  <div className="h-3 w-11/12 max-w-xl animate-pulse rounded-full bg-slate-100" />
                  <div className="h-3 w-7/12 max-w-lg animate-pulse rounded-full bg-slate-100" />
                </div>

                <div className="mt-8 grid gap-2 min-[460px]:grid-cols-3">
                  {["New arrivals", "In stock", "Fast checkout"].map((label) => (
                    <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="h-7 w-14 animate-pulse rounded-xl bg-slate-200" />
                      <p className="mt-2 text-xs font-bold uppercase text-slate-400">{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <aside className="border-t border-slate-100 bg-slate-950 p-6 text-white sm:p-8 lg:border-l lg:border-t-0">
                <div className="h-3 w-28 animate-pulse rounded-full bg-white/25" />
                <div className="mt-4 h-8 w-48 animate-pulse rounded-2xl bg-white/15" />
                <div className="mt-6 space-y-3">
                  {filterGroups.slice(0, 4).map((label) => (
                    <div key={label} className="rounded-2xl border border-white/10 bg-white/10 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold text-white/60">{label}</p>
                        <div className="h-4 w-4 animate-pulse rounded-full bg-white/25" />
                      </div>
                      <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-white/15" />
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0 flex-1">
              <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
              <div className="mt-3 h-6 w-full max-w-md animate-pulse rounded-2xl bg-slate-100" />
            </div>
            <div className="flex flex-wrap gap-2">
              {filterGroups.slice(0, 4).map((label) => (
                <div key={label} className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {productSkeletons.map((_, index) => (
              <div key={index} className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                <div className="aspect-[4/5] animate-pulse bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_50%,#cbd5e1_100%)]" />
                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-3 w-16 animate-pulse rounded-full bg-slate-100" />
                    <div className="h-8 w-8 animate-pulse rounded-full bg-slate-100" />
                  </div>
                  <div className="h-5 w-5/6 animate-pulse rounded-2xl bg-slate-200" />
                  <div className="h-5 w-1/2 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-10 w-full animate-pulse rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
