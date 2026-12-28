import { t } from "@shoppilot/shared";
import { formatMoney, productImage, type Product } from "../lib/storefront";
import { needsOptionChoice } from "../lib/productOptions";
import { useQuickAdd } from "../lib/useQuickAdd";
import { Link } from "react-router-dom";
import { StorePhoto } from "./StorePhoto";

/** What the owner puts beside this product, each with its own button, so nobody buys two things by accident. */
export function GoesWith({ title, products, currency }: { title: string; products: Product[]; currency: string }) {
  if (!products.length) return null;
  return (
    <section aria-label={title} className="mt-7">
      <h2 className="text-[15px] font-semibold text-slate-950">{title}</h2>
      <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
        {products.map((product) => <Row key={product._id} product={product} currency={currency} />)}
      </ul>
    </section>
  );
}

function Row({ product, currency }: { product: Product; currency: string }) {
  const { state, add } = useQuickAdd(product);
  const isReduced = product.discountPrice !== null && product.discountPrice !== undefined;
  const isSoldOut = product.stock <= 0;
  const label = isSoldOut ? t("Sold out") : state === "saving" ? t("Adding…") : state === "added" ? t("Added") : state === "error" ? t("Try again") : t("Add");

  return (
    <li className="flex items-center gap-3.5 py-3">
      <Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true" className="block w-16 shrink-0">
        <StorePhoto src={productImage(product)} widths={[160, 320]} defaultWidth={160} sizes="64px" alt="" loading="lazy" className="aspect-[4/5] w-full rounded-thumb bg-photo-ground object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/products/${product.slug}`} className="-my-1 line-clamp-2 py-1 text-sm leading-5 text-slate-950 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{product.name}</Link>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className={isReduced ? "text-red-700" : "text-slate-700"}>{formatMoney(product.discountPrice ?? product.price, currency)}</span>
          {isReduced ? <s className="text-[13px] text-slate-500"><span className="sr-only">{t("Old price:")} </span>{formatMoney(product.price, currency)}</s> : null}
        </p>
      </div>
      <button type="button" disabled={isSoldOut || state === "saving"} aria-label={needsOptionChoice(product) && !isSoldOut ? t("Choose the options of {name}", { name: product.name }) : `${label}: ${product.name}`} onClick={() => void add()} className="btn btn-outline min-h-11 shrink-0 !px-5">
        {label}
      </button>
    </li>
  );
}
