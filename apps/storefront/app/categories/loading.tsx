import { StorefrontShell } from "../components/StorefrontHeader";

export default function Loading() {
  const categorySkeletons = Array.from({ length: 8 });

  return (
    <StorefrontShell label="Categories">
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,rgba(180,140,90,0.14),transparent_34%),#fff]">
        <div className="mx-auto max-w-[1500px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
          <div className="h-3 w-28 animate-pulse rounded-full bg-[#d8cbb9]" />
          <div className="mt-4 grid gap-7 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div>
              <div className="h-11 w-full max-w-lg animate-pulse rounded-2xl bg-slate-200 sm:h-14 lg:h-16" />
              <div className="mt-3 h-11 w-3/4 max-w-md animate-pulse rounded-2xl bg-slate-100 sm:h-14 lg:hidden" />
              <div className="mt-5 space-y-3">
                <div className="h-3 w-full max-w-2xl animate-pulse rounded-full bg-slate-100" />
                <div className="h-3 w-10/12 max-w-xl animate-pulse rounded-full bg-slate-100" />
                <div className="h-3 w-7/12 max-w-lg animate-pulse rounded-full bg-slate-100" />
              </div>
            </div>
            <div className="h-12 w-full animate-pulse rounded-2xl border border-slate-100 bg-white shadow-sm" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-16">
        <div className="mb-5 flex flex-col gap-3 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_16px_45px_rgba(69,48,27,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 flex-1">
            <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
            <div className="mt-3 h-6 w-full max-w-sm animate-pulse rounded-2xl bg-slate-100" />
          </div>
          <div className="flex flex-wrap gap-2">
            {["Featured", "New", "Sale"].map((label) => (
              <div key={label} className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 min-[430px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 2xl:grid-cols-4">
          {categorySkeletons.map((_, index) => (
            <div key={index} className="overflow-hidden rounded-3xl border border-[#e8dfd2] bg-white shadow-[0_16px_45px_rgba(69,48,27,0.08)]">
              <div className="relative aspect-[3/4] overflow-hidden bg-slate-200 sm:aspect-[4/5]">
                <div className="absolute inset-0 animate-pulse bg-[linear-gradient(135deg,#cbd5e1_0%,#f8fafc_48%,#e2e8f0_100%)]" />
                <div className="absolute left-4 top-4 h-9 w-28 animate-pulse rounded-2xl bg-white/80" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent p-5 sm:p-6">
                  <div className="h-8 w-3/4 animate-pulse rounded-2xl bg-white/35" />
                  <div className="mt-3 h-3 w-full animate-pulse rounded-full bg-white/25" />
                  <div className="mt-2 h-3 w-2/3 animate-pulse rounded-full bg-white/20" />
                  <div className="mt-5 h-11 w-32 animate-pulse rounded-2xl bg-white/80" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </StorefrontShell>
  );
}
