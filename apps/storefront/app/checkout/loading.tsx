import { StorefrontShell } from "../components/StorefrontHeader";

export default function Loading() {
  return (
    <StorefrontShell label="Checkout">
      <section className="bg-[#f6f7f9] px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4 rounded-[1.75rem] border border-white bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
            <div className="h-6 w-48 animate-pulse rounded-full bg-slate-200" />
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-11 w-full animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[1.75rem] border border-white bg-white shadow-[0_16px_45px_rgba(15,23,42,0.06)]" />
        </div>
      </section>
    </StorefrontShell>
  );
}
