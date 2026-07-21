import { StorefrontShell } from "../../components/StorefrontHeader";

export default function Loading() {
  const productSkeletons = Array.from({ length: 8 });
  const filterSkeletons = ["Style", "Color", "Size", "Price"];

  return (
    <StorefrontShell label="Collection">
      <section className="bg-[#f6f7f9] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-stretch">
            <div className="overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)]">
              <div className="grid min-h-[320px] gap-0 md:grid-cols-[1.04fr_0.96fr]">
                <div className="flex flex-col justify-between gap-8 p-6 sm:p-8 lg:p-10">
                  <div>
                    <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
                    <div className="mt-5 h-10 w-full max-w-xl animate-pulse rounded-2xl bg-slate-200 sm:h-12" />
                    <div className="mt-3 h-10 w-4/5 max-w-lg animate-pulse rounded-2xl bg-slate-100 sm:h-12" />
                    <div className="mt-6 space-y-3">
                      <div className="h-3 w-full max-w-xl animate-pulse rounded-full bg-slate-100" />
                      <div className="h-3 w-11/12 max-w-lg animate-pulse rounded-full bg-slate-100" />
                      <div className="h-3 w-2/3 max-w-md animate-pulse rounded-full bg-slate-100" />
                    </div>
                  </div>

                  <div className="grid gap-2 min-[440px]:grid-cols-3">
                    {["Products", "Fresh picks", "Ready to shop"].map((label) => (
                      <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <div className="h-7 w-12 animate-pulse rounded-xl bg-slate-200" />
                        <p className="mt-2 text-xs font-bold uppercase text-slate-400">{label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative min-h-64 overflow-hidden bg-slate-200 md:min-h-full">
                  <div className="absolute inset-0 animate-pulse bg-[linear-gradient(120deg,#e2e8f0_0%,#f8fafc_42%,#cbd5e1_100%)]" />
                  <div className="absolute inset-x-5 bottom-5 rounded-3xl border border-white/55 bg-white/75 p-4 shadow-xl backdrop-blur">
                    <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                    <div className="mt-3 h-6 w-44 animate-pulse rounded-2xl bg-slate-300" />
                  </div>
                </div>
              </div>
            </div>

            <aside className="rounded-[2rem] border border-white bg-white p-5 shadow-[0_22px_70px_rgba(15,23,42,0.07)] sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="h-3 w-20 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-3 h-7 w-36 animate-pulse rounded-2xl bg-slate-200" />
                </div>
                <div className="h-11 w-11 animate-pulse rounded-full bg-slate-100" />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2">
                {filterSkeletons.map((label) => (
                  <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="h-3 w-12 animate-pulse rounded-full bg-slate-200" />
                    <p className="mt-3 text-sm font-bold text-slate-400">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl bg-slate-950 p-4">
                <div className="h-3 w-24 animate-pulse rounded-full bg-white/25" />
                <div className="mt-3 h-10 w-full animate-pulse rounded-2xl bg-white/15" />
              </div>
            </aside>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0 flex-1">
              <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
              <div className="mt-3 h-6 w-full max-w-sm animate-pulse rounded-2xl bg-slate-100" />
            </div>
            <div className="flex flex-wrap gap-2">
              {filterSkeletons.map((label) => (
                <div key={label} className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {productSkeletons.map((_, index) => (
              <div key={index} className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                <div className="aspect-[4/5] animate-pulse bg-slate-200" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-16 animate-pulse rounded-full bg-slate-100" />
                  <div className="h-5 w-4/5 animate-pulse rounded-2xl bg-slate-200" />
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-20 animate-pulse rounded-2xl bg-slate-100" />
                    <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
