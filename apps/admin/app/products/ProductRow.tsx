import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SmallPhoto } from "../components/SmallPhoto";
import { Toggle } from "../components/simpleForm";
import { StockLine } from "../inventory/StockLine";
import { storefrontUrl } from "../lib/storefront";
import { PriceCell } from "./PriceCell";
import { SampleBadge } from "./SampleNotice";
import type { Product } from "./types";

/** The same as in the stock list: from here on a number is shown in yellow. */
const lowStockFrom = 5;
const smallLink = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-zinc-400 transition hover:text-white lg:min-h-8";

/** The columns of the list, for the names above it too. */
export const productColumns = "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,3fr)_8.5rem] lg:items-start lg:gap-6";

type ProductRowProps = {
  product: Product;
  mayChange: boolean;
  isChosen: boolean;
  onChoose: (isChosen: boolean) => void;
  onSave: (changes: Partial<Product>) => Promise<boolean>;
  onStock: (variantId: string, stock: number, waiting: number) => void;
  onProblem: () => void;
};

export function ProductRow({ product, mayChange, isChosen, onChoose, onSave, onStock, onProblem }: ProductRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const category = product.category && typeof product.category !== "string" ? product.category.name : "";
  const sizes = (product.variants ?? []).filter(({ enabled }) => enabled);
  const pieces = sizes.reduce((sum, { stock }) => sum + stock, 0);
  const isSoldOut = sizes.length ? pieces === 0 : product.stock <= 0;
  const missing = sizes.filter(({ stock }) => stock <= 0).length;

  return (
    <li className={`space-y-2 p-4 transition sm:p-5 lg:space-y-0 ${productColumns} ${isChosen ? "bg-emerald-500/10" : ""}`}>
      <div className="flex min-w-0 items-start gap-3">
        {mayChange ? (
          // The whole corner is the target, not only the small box.
          <label className="-m-3 shrink-0 cursor-pointer p-3 pt-7">
            <input type="checkbox" aria-label={`Choose ${product.name}`} checked={isChosen} onChange={(event) => onChoose(event.target.checked)} className="block h-5 w-5 cursor-pointer accent-emerald-500" />
          </label>
        ) : null}
        <SmallPhoto src={product.images[0]} className={`h-20 w-16 rounded-xl ${product.isActive ? "" : "opacity-50"}`} />
        <div className="min-w-0">
          <Link href={`/products/${product._id}`} className="line-clamp-2 break-words font-semibold leading-6 text-white underline-offset-4 hover:underline">{product.name}</Link>
          <p className="flex flex-wrap items-center gap-x-2 text-sm leading-6 text-zinc-400">
            {category || "No category"}
            {product.isFeatured ? <span className="text-zinc-300">· Featured</span> : null}
            {product.isSample ? <SampleBadge /> : null}
          </p>
          <p className="flex gap-4">
            <Link href={`/products/${product._id}`} aria-label={`${mayChange ? "Edit" : "Open"} ${product.name}`} className={smallLink}>{mayChange ? "Edit" : "Open"}</Link>
            {product.isActive ? <a href={storefrontUrl(`/products/${product.slug}`)} target="_blank" rel="noopener noreferrer" aria-label={`See ${product.name} in the store`} className={smallLink}>See in store</a> : null}
          </p>
        </div>
      </div>

      <PriceCell product={product} mayChange={mayChange} onSave={onSave} />

      <div className="min-w-0">
        {sizes.length ? (
          <button type="button" aria-expanded={isOpen} aria-label={`Pieces of ${product.name}`} onClick={() => setIsOpen((open) => !open)} className="-mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
            <span>
              <span className={`block font-semibold ${isSoldOut ? "text-red-300" : "text-white"}`}>{isSoldOut ? "Sold out" : `${pieces} pieces`}</span>
              <span className={`block text-sm ${missing && !isSoldOut ? "text-amber-300" : "text-zinc-400"}`}>{missing && !isSoldOut ? `${missing} of ${sizes.length} kinds sold out` : `in ${sizes.length} ${sizes.length === 1 ? "kind" : "kinds"}`}</span>
            </span>
            <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-zinc-500 transition ${isOpen ? "rotate-180" : ""}`} />
          </button>
        ) : <StockLine productId={product._id} productName={product.name} line={{ variantId: "", label: "", stock: product.stock }} lowFrom={lowStockFrom} mayChange={mayChange} isColumn onSaved={(stock, waiting) => onStock("", stock, waiting)} onProblem={onProblem} />}
      </div>

      {mayChange ? <Toggle label={product.isActive ? "In the store" : "Hidden"} name={`Show ${product.name} in the store`} checked={product.isActive} onChange={(isActive) => void onSave({ isActive })} /> : <p className="text-sm font-semibold text-zinc-300">{product.isActive ? "In the store" : "Hidden"}</p>}

      {isOpen && sizes.length ? (
        <div className="grid gap-x-8 gap-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:grid-cols-2 lg:col-span-4 xl:grid-cols-3">
          {sizes.map((size) => <StockLine key={size.id} productId={product._id} productName={product.name} line={{ variantId: size.id, label: size.title, stock: size.stock }} lowFrom={lowStockFrom} mayChange={mayChange} onSaved={(stock, waiting) => onStock(size.id, stock, waiting)} onProblem={onProblem} />)}
        </div>
      ) : null}
    </li>
  );
}
