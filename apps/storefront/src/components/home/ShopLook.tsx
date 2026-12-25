import { readLookPoints, readLookRatio } from "@shoppilot/shared";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatMoney, productImage } from "../../lib/storefront";
import type { PageSection } from "../../pages/home/loader";
import { ProductCard } from "../ProductCard";
import { openQuickAdd } from "../quickAddEvents";
import { StorePhoto, WidePhoto } from "../StorePhoto";

/** One photo of a complete outfit, with a dot on each piece and the pieces beside it. */
export function ShopLook({ section, heading, currency }: { section: PageSection; heading: ReactNode; currency: string }) {
  const [openId, setOpenId] = useState("");
  const products = section.linkedProducts;
  if (!section.image || !products.length) return null;

  const ratio = readLookRatio(section.settings?.ratio);
  const isWide = ratio > 1.3;
  const points = readLookPoints(section.settings?.points, products.map((product) => product._id));
  const open = products.find((product) => product._id === openId);

  return (
    <section className="bg-white py-10 sm:py-16 lg:py-24">
      {heading}
      <div className={`mx-auto mt-7 grid max-w-[1500px] gap-6 px-3 sm:mt-10 sm:px-5 lg:gap-10 lg:px-8 ${isWide ? "" : "lg:grid-cols-2 lg:items-center"}`}>
        <div className="mx-auto w-full" style={{ maxWidth: `${Math.round(860 * ratio)}px` }}>
          <div className="relative overflow-hidden bg-slate-100" style={{ aspectRatio: ratio }}>
            <WidePhoto src={section.image} sizes={isWide ? "(min-width: 1500px) 1440px, 95vw" : "(min-width: 1024px) 48vw, 95vw"} alt={section.settings?.imageAlt || section.title || "A complete look"} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            {points.map((point) => {
              const product = products.find((item) => item._id === point.product)!;
              const isOpen = openId === product._id;
              return (
                <button
                  key={product._id}
                  type="button"
                  aria-label={`Show ${product.name}`}
                  aria-pressed={isOpen}
                  onClick={() => setOpenId(isOpen ? "" : product._id)}
                  style={{ left: `${point.x}%`, top: `${point.y}%` }}
                  className="group absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none"
                >
                  <span className={`grid h-7 w-7 place-items-center rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] ring-2 ring-white/60 transition group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-slate-950 ${isOpen ? "scale-110" : ""}`}>
                    <span className={`rounded-full bg-brand transition-all ${isOpen ? "h-3.5 w-3.5" : "h-2 w-2"}`} />
                  </span>
                </button>
              );
            })}
          </div>
          {/* Always there and always as high, so it covers no dot and nothing moves. */}
          {points.length ? (
            <div role="status" className="flex h-20 items-center gap-3 border border-t-0 border-slate-200 bg-white px-3">
              {open ? (
                <>
                  <StorePhoto src={productImage(open)} alt="" className="h-16 w-12 shrink-0 object-cover" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/products/${open.slug}`} className="block truncate py-1 text-sm font-medium text-slate-950 hover:underline">{open.name}</Link>
                    <p className="text-sm font-semibold text-slate-950">{formatMoney(open.discountPrice ?? open.price, currency)}</p>
                  </div>
                  <button type="button" disabled={open.stock <= 0} aria-label={open.stock > 0 ? `Add ${open.name} to bag` : undefined} onClick={() => openQuickAdd(open)} className="min-h-11 shrink-0 bg-brand px-4 text-xs font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:bg-slate-200 disabled:text-slate-600">
                    {open.stock > 0 ? "Add to bag" : "Sold out"}
                  </button>
                </>
              ) : (
                <p className="w-full text-center text-sm text-slate-600">Choose a dot to see the product.</p>
              )}
            </div>
          ) : null}
        </div>
        <div className={`grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 ${isWide ? "md:grid-cols-4" : products.length === 1 ? "lg:max-w-sm" : ""}`}>
          {products.map((product) => (
            <ProductCard key={product._id} product={product} currency={currency} presentation="editorial" showDescription={false} showStock={false} />
          ))}
        </div>
      </div>
    </section>
  );
}
