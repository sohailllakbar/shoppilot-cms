import { StorefrontShell } from "../components/StorefrontHeader";

export default function Loading() {
  const suggestionSkeletons = Array.from({ length: 6 });
  const productSkeletons = Array.from({ length: 8 });

  return (
    <StorefrontShell label="Search">
      <section className="bg-[#f6f7f9] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="overflow-hidden rounded-[2rem] border border-dashed border-[#d8cdbf] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.9),_transparent_38%),white] px-5 py-10 text-center shadow-[0_24px_65px_-45px_rgba(15,23,42,0.4)] sm:px-10 sm:py-14">
            <div className="mx-auto h-3 w-32 animate-pulse rounded-full bg-slate-200" />
            <div className="mx-auto mt-5 h-10 w-full max-w-2xl animate-pulse rounded-2xl bg-slate-200 sm:h-12" />
            <div className="mx-auto mt-3 h-10 w-4/5 max-w-xl animate-pulse rounded-2xl bg-slate-100 sm:h-12" />
            <div className="mx-auto mt-5 max-w-2xl space-y-3">
              <div className="h-3 w-full animate-pulse rounded-full bg-slate-100" />
              <div className="mx-auto h-3 w-3/4 animate-pulse rounded-full bg-slate-100" />
            </div>
            <div className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-2.5">
              {suggestionSkeletons.map((_, index) => (
                <div key={index} className="h-11 w-24 animate-pulse rounded-2xl border border-[#ddd3c5] bg-white shadow-sm" />
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="rounded-[2rem] border border-white bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="h-3 w-20 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-3 h-7 w-32 animate-pulse rounded-2xl bg-slate-200" />
                </div>
                <div className="h-11 w-11 animate-pulse rounded-full bg-slate-100" />
              </div>

              <div className="mt-6 space-y-3">
                {["Category", "Price", "Tags", "Sort"].map((label) => (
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

            <div className="min-w-0">
              <div className="mb-5 flex flex-col gap-3 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                  <div className="mt-3 h-6 w-full max-w-sm animate-pulse rounded-2xl bg-slate-100" />
                </div>
                <div className="h-11 w-full animate-pulse rounded-2xl bg-slate-100 sm:w-44" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {productSkeletons.map((_, index) => (
                  <div key={index} className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                    <div className="aspect-[4/5] animate-pulse bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_50%,#cbd5e1_100%)]" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-16 animate-pulse rounded-full bg-slate-100" />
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
