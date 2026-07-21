import { StorefrontShell } from "../../components/StorefrontHeader";

export default function Loading() {
  const thumbnails = Array.from({ length: 4 });
  const optionRows = ["Size", "Color", "Quantity"];
  const relatedProducts = Array.from({ length: 4 });

  return (
    <StorefrontShell label="Product">
      <section className="bg-[#f6f7f9] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-400">
            <div className="h-4 w-16 animate-pulse rounded-full bg-slate-200" />
            <span>/</span>
            <div className="h-4 w-24 animate-pulse rounded-full bg-slate-200" />
            <span>/</span>
            <div className="h-4 w-32 animate-pulse rounded-full bg-slate-100" />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] xl:gap-7">
            <div className="min-w-0">
              <div className="grid gap-3 lg:grid-cols-[92px_minmax(0,1fr)]">
                <div className="order-2 grid grid-cols-4 gap-2 lg:order-1 lg:grid-cols-1">
                  {thumbnails.map((_, index) => (
                    <div key={index} className="aspect-square animate-pulse rounded-2xl border border-white bg-slate-200 shadow-sm" />
                  ))}
                </div>

                <div className="order-1 overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)] lg:order-2">
                  <div className="aspect-[4/5] min-h-[420px] animate-pulse bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_48%,#cbd5e1_100%)] sm:aspect-[5/6] lg:min-h-[640px]" />
                </div>
              </div>
            </div>

            <aside className="min-w-0 rounded-[2rem] border border-white bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] sm:p-6 lg:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-5 h-10 w-full max-w-lg animate-pulse rounded-2xl bg-slate-200 sm:h-12" />
                  <div className="mt-3 h-10 w-3/4 max-w-md animate-pulse rounded-2xl bg-slate-100 sm:h-12" />
                </div>
                <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-slate-100" />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="h-9 w-28 animate-pulse rounded-full bg-slate-200" />
                <div className="h-7 w-20 animate-pulse rounded-full bg-rose-100" />
              </div>

              <div className="mt-6 space-y-3">
                <div className="h-3 w-full animate-pulse rounded-full bg-slate-100" />
                <div className="h-3 w-11/12 animate-pulse rounded-full bg-slate-100" />
                <div className="h-3 w-7/12 animate-pulse rounded-full bg-slate-100" />
              </div>

              <div className="mt-7 space-y-4">
                {optionRows.map((label) => (
                  <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold text-slate-400">{label}</p>
                      <div className="h-4 w-16 animate-pulse rounded-full bg-slate-200" />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <div className="h-11 w-20 animate-pulse rounded-2xl bg-white shadow-sm" />
                      <div className="h-11 w-20 animate-pulse rounded-2xl bg-white shadow-sm" />
                      <div className="h-11 w-20 animate-pulse rounded-2xl bg-white shadow-sm" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <div className="h-14 animate-pulse rounded-2xl bg-slate-950" />
                <div className="h-14 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
              </div>

              <div className="mt-7 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
                {["Delivery", "Exchange", "Secure checkout", "Support"].map((label) => (
                  <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="h-8 w-8 animate-pulse rounded-xl bg-white shadow-sm" />
                    <p className="mt-3 text-xs font-black uppercase tracking-[0.16em] text-slate-400">{label}</p>
                    <div className="mt-2 h-3 w-4/5 animate-pulse rounded-full bg-slate-100" />
                  </div>
                ))}
              </div>
            </aside>
          </div>

          <section className="mt-7 rounded-[2rem] border border-white bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:p-6 lg:p-8">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
                <div className="mt-3 h-8 w-56 animate-pulse rounded-2xl bg-slate-100" />
              </div>
              <div className="h-11 w-36 animate-pulse rounded-2xl bg-slate-100" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((_, index) => (
                <div key={index} className="overflow-hidden rounded-[1.75rem] border border-slate-100 bg-slate-50">
                  <div className="aspect-[4/5] animate-pulse bg-slate-200" />
                  <div className="space-y-3 p-4">
                    <div className="h-3 w-16 animate-pulse rounded-full bg-slate-100" />
                    <div className="h-5 w-5/6 animate-pulse rounded-2xl bg-slate-200" />
                    <div className="h-5 w-1/2 animate-pulse rounded-2xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </StorefrontShell>
  );
}
