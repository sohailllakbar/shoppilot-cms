import { Link } from "react-router-dom";
import { StorefrontShell } from "../../components/StorefrontHeader";

export default function ProductNotFound() {
  return (
    <StorefrontShell label="Product not found">
      <section className="bg-[#f6f7f9] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
        <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-[1180px] items-center justify-center">
          <div className="grid w-full overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_24px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-black uppercase tracking-[0.18em] text-rose-700">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.12)]" />
                Product unavailable
              </div>

              <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">This product is not available</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                The product may be unpublished, sold out, or moved to a different collection. You can continue browsing the latest styles.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                  Browse products
                </Link>
                <Link to="/categories" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                  Shop categories
                </Link>
              </div>
            </div>

            <aside className="border-t border-slate-100 bg-slate-950 p-6 text-white sm:p-8 lg:border-l lg:border-t-0">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-white/45">Keep shopping</p>
              <div className="mt-5 grid gap-3">
                {[
                  ["New styles", "Explore recently added products."],
                  ["Popular categories", "Find similar products by category."],
                  ["Wishlist", "Check saved products you liked."]
                ].map(([title, text]) => (
                  <div key={title} className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-white/60">{text}</p>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
