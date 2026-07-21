import { StorefrontShell } from "../../components/StorefrontHeader";

export default function Loading() {
  const productSkeletons = Array.from({ length: 8 });
  const filterSkeletons = ["Sizes", "Colors", "Prices", "Sort"];

  return (
    <StorefrontShell label="Category">
      <section className="bg-[#f6f7f9] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
            <aside className="order-2 rounded-[2rem] border border-white bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.06)] lg:order-1 lg:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="h-3 w-20 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-3 h-7 w-32 animate-pulse rounded-2xl bg-slate-200" />
                </div>
                <div className="h-11 w-11 animate-pulse rounded-full bg-slate-100" />
              </div>

              <div className="mt-6 space-y-3">
                {filterSkeletons.map((label) => (
                  <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold text-slate-400">{label}</p>
                      <div className="h-4 w-4 animate-pulse rounded-full bg-slate-200" />
                    </div>
                    <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-slate-100" />
                    <div className="mt-2 h-3 w-2/3 animate-pulse rounded-full bg-slate-100" />
                  </div>
                ))}
              </div>
            </aside>

            <div className="order-1 min-w-0 lg:order-2">
              <div className="overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)]">
                <div className="grid min-h-[320px] md:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="flex flex-col justify-between gap-8 p-6 sm:p-8 lg:p-10">
                    <div>
                      <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                      <div className="mt-5 h-11 w-full max-w-xl animate-pulse rounded-2xl bg-slate-200 sm:h-14" />
                      <div className="mt-3 h-11 w-3/4 max-w-lg animate-pulse rounded-2xl bg-slate-100 sm:h-14" />
                      <div className="mt-6 space-y-3">
                        <div className="h-3 w-full max-w-2xl animate-pulse rounded-full bg-slate-100" />
                        <div className="h-3 w-10/12 max-w-xl animate-pulse rounded-full bg-slate-100" />
                        <div className="h-3 w-7/12 max-w-lg animate-pulse rounded-full bg-slate-100" />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {["Everyday", "Occasion", "New season"].map((label) => (
                        <div key={label} className="rounded-full border border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold uppercase text-slate-400">
                          {label}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative min-h-64 overflow-hidden bg-slate-200 md:min-h-full">
                    <div className="absolute inset-0 animate-pulse bg-[linear-gradient(135deg,#cbd5e1_0%,#f8fafc_48%,#e2e8f0_100%)]" />
                    <div className="absolute inset-x-5 bottom-5 rounded-3xl border border-white/60 bg-white/80 p-4 shadow-xl backdrop-blur">
                      <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
                      <div className="mt-3 h-6 w-40 animate-pulse rounded-2xl bg-slate-300" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-3 h-6 w-full max-w-md animate-pulse rounded-2xl bg-slate-100" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {filterSkeletons.slice(0, 3).map((label) => (
                    <div key={label} className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
                  ))}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {productSkeletons.map((_, index) => (
                  <div key={index} className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                    <div className="aspect-[4/5] animate-pulse bg-slate-200" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-14 animate-pulse rounded-full bg-slate-100" />
                      <div className="h-5 w-5/6 animate-pulse rounded-2xl bg-slate-200" />
                      <div className="h-5 w-1/2 animate-pulse rounded-2xl bg-slate-100" />
                      <div className="h-10 w-full animate-pulse rounded-full bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
