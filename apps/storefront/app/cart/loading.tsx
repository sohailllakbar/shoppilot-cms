import { StorefrontShell } from "../components/StorefrontHeader";

export default function Loading() {
  return (
    <StorefrontShell label="Basket">
      <section className="bg-[#f6f7f9] px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="h-6 w-40 animate-pulse rounded-full bg-slate-200" />
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex gap-4 rounded-[1.75rem] border border-white bg-white p-4 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                <div className="h-24 w-24 shrink-0 animate-pulse rounded-2xl bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_50%,#cbd5e1_100%)]" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-4 w-1/3 animate-pulse rounded-full bg-slate-100" />
                  <div className="h-8 w-24 animate-pulse rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]" />
        </div>
      </section>
    </StorefrontShell>
  );
}
