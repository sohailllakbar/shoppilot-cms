import { Link } from "react-router-dom";
import { StorefrontShell } from "../../components/StorefrontHeader";

export default function CategoryNotFound() {
  return (
    <StorefrontShell label="Category not found">
      <section className="mx-auto max-w-[1100px] px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-10 lg:py-28">
        <div className="overflow-hidden rounded-[2rem] border border-dashed border-[#d8cdbf] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.9),_transparent_38%),white] px-5 py-12 shadow-[0_28px_75px_-48px_rgba(15,23,42,0.48)] sm:px-12 sm:py-16">
          <div aria-hidden="true" className="mx-auto mb-7 grid h-20 w-20 place-items-center rounded-3xl border border-[#ddd3c5] bg-white text-2xl font-semibold tracking-[-0.04em] text-slate-950 shadow-sm sm:h-24 sm:w-24 sm:text-3xl">404</div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Category unavailable</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">This category is not available</h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">The category may have been renamed, hidden, or removed. Explore all categories or browse every product.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/categories" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">View categories</Link>
            <Link to="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">Browse products</Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
