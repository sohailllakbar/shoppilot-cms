import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RowButton } from "../components/simpleForm";
import { useMoney } from "../lib/useMoney";
import { withOwnPrices } from "./productData";
import type { Product } from "./types";

const field = "h-11 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
const onlyAmount = (text: string) => text.replace(/[^\d.]/g, "");

type PriceCellProps = { product: Product; mayChange: boolean; onSave: (prices: { price: number; discountPrice: number | null }) => Promise<boolean> };

/** What the product costs. One tap makes it two fields; money is saved only with the button. */
export function PriceCell({ product, mayChange, onSave }: PriceCellProps) {
  const { formatMoney, symbol } = useMoney();
  const own = withOwnPrices(product);
  const [draft, setDraft] = useState<{ price: string; reduced: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // A size can cost more than the others. Those prices are on the page of the product.
  const sizes = (product.variants ?? []).filter(({ enabled, price }) => enabled && price !== null);
  if (sizes.length) {
    const all = [...sizes.map((size) => size.discountPrice ?? size.price ?? 0), ...(sizes.length < (product.variants ?? []).filter(({ enabled }) => enabled).length ? [product.discountPrice ?? product.price] : [])];
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return (
      <div className="min-w-0">
        <p className="font-semibold text-strong">{low === high ? formatMoney(low) : `${formatMoney(low)} to ${formatMoney(high)}`}</p>
        <Link href={`/products/${product._id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 transition hover:text-strong lg:min-h-8">Sizes have their own price</Link>
      </div>
    );
  }

  const shown = (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className="font-semibold text-strong">{formatMoney(product.discountPrice ?? product.price)}</span>
      {product.discountPrice !== null && product.discountPrice < product.price ? <s className="text-sm text-zinc-500">{formatMoney(product.price)}</s> : null}
    </span>
  );
  const inSale = product.sale ? <p className="text-sm leading-6 text-amber-300">{product.sale.percent}% off: {product.sale.name}</p> : null;

  if (!draft) {
    return (
      <div className="min-w-0">
        {mayChange ? (
          <button type="button" aria-label={`Change the price of ${product.name}`} onClick={() => setDraft({ price: String(own.price), reduced: own.discountPrice === null ? "" : String(own.discountPrice) })} className="group -mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
            {shown}
            <Pencil aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:text-strong" />
          </button>
        ) : shown}
        {inSale}
      </div>
    );
  }

  const price = Number(draft.price);
  const reduced = draft.reduced.trim() ? Number(draft.reduced) : null;
  const problem = !draft.price.trim() || !Number.isFinite(price) ? "Please write the price." : reduced !== null && !Number.isFinite(reduced) ? "Please check the sale price." : reduced !== null && reduced >= price ? "The sale price must be lower." : "";
  const save = async () => {
    if (problem || isBusy) return;
    setIsBusy(true);
    if (await onSave({ price, discountPrice: reduced })) setDraft(null);
    setIsBusy(false);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      onKeyDown={(event) => event.key === "Escape" && setDraft(null)}
      className="min-w-0 space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="min-w-0 text-sm text-zinc-400">Price ({symbol})
          <input autoFocus inputMode="decimal" value={draft.price} onFocus={(event) => event.target.select()} onChange={(event) => setDraft({ ...draft, price: onlyAmount(event.target.value) })} className={`mt-1 ${field}`} />
        </label>
        <label className="min-w-0 text-sm text-zinc-400">Sale price
          <input inputMode="decimal" value={draft.reduced} placeholder="None" onChange={(event) => setDraft({ ...draft, reduced: onlyAmount(event.target.value) })} className={`mt-1 ${field}`} />
        </label>
      </div>
      {problem ? <p role="status" className="text-sm text-amber-300">{problem}</p> : product.sale ? inSale : null}
      <div className="flex gap-2">
        <button type="submit" disabled={Boolean(problem) || isBusy} className="min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50">{isBusy ? "Saving…" : "Save"}</button>
        <RowButton onClick={() => setDraft(null)}>Cancel</RowButton>
      </div>
    </form>
  );
}
