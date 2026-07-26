import { StorefrontShell } from "./components/StorefrontHeader";

export default function Loading() {
  return (
    <StorefrontShell>
      <section className="bg-[#f6f7f9] px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1440px] space-y-8">
          <div className="overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)]">
            <div className="aspect-[16/7] w-full animate-pulse bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_50%,#cbd5e1_100%)]" />
          </div>

          <div className="space-y-4">
            <div className="h-3 w-32 animate-pulse rounded-full bg-slate-200" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                  <div className="aspect-[4/5] animate-pulse bg-[linear-gradient(135deg,#e2e8f0_0%,#f8fafc_50%,#cbd5e1_100%)]" />
                  <div className="space-y-3 p-4">
                    <div className="h-5 w-5/6 animate-pulse rounded-2xl bg-slate-200" />
                    <div className="h-5 w-1/2 animate-pulse rounded-2xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
