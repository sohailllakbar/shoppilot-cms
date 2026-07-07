import Link from "next/link";
import { StorefrontShell } from "../../components/StorefrontHeader";

export default function CollectionNotFound() {
  return (
    <StorefrontShell label="Collection not found">
      <section className="mx-auto max-w-[960px] px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-10">
        <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Collection unavailable</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">This collection is not available</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-500">The collection may have been moved, hidden, or removed. Browse the full catalog to keep shopping.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/products" className="rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">Browse products</Link>
            <Link href="/" className="rounded-full border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Back to home</Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
