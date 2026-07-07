import Link from "next/link";
import { StorefrontShell } from "../../components/StorefrontHeader";

export default function CategoryNotFound() {
  return (
    <StorefrontShell label="Category not found">
      <section className="mx-auto max-w-[960px] px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-10">
        <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Category unavailable</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">This category is not available</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-500">The category may have been renamed, hidden, or removed. Explore all categories or browse every product.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/categories" className="rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">View categories</Link>
            <Link href="/products" className="rounded-full border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Browse products</Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
