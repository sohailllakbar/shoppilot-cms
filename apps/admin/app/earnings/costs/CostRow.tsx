import { useId, useState } from "react";
import { SmallPhoto } from "../../components/SmallPhoto";
import { useMoney } from "../../lib/useMoney";
import { leftText, readCost } from "../costText";
import type { CostProduct } from "../types";

export const keyOf = (product: string, variantId: string) => `${product}/${variantId}`;

type CostRowProps = { product: CostProduct; may: boolean; typed: Record<string, string>; onType: (variantId: string, text: string, saved: number | null) => void };

/** One product and its cost. Most have one cost for all sizes, so the sizes stay closed until somebody wants them. */
export function CostRow({ product, may, typed, onType }: CostRowProps) {
  const { formatMoney } = useMoney();
  const [isOpen, setIsOpen] = useState(product.sizes.some(({ cost }) => cost !== null));
  const textOf = (variantId: string, saved: number | null) => typed[keyOf(product._id, variantId)] ?? (saved === null ? "" : String(saved));
  const cost = readCost(textOf("", product.cost));
  const own = product.sizes.map((size) => readCost(textOf(size.variantId, size.cost)));
  const isEachKnown = own.length > 0 && own.every((each) => each !== null);
  const left = leftText(product.price, cost, formatMoney);

  return (
    <li className="p-4 sm:p-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <SmallPhoto src={product.image} className="h-16 w-12 rounded-lg" />
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start sm:gap-5">
          <div className="min-w-0">
            <p className="break-words font-semibold leading-6 text-strong">{product.name}</p>
            <p className={`mt-0.5 text-sm leading-6 ${left.includes("not more") ? "text-amber-300" : "text-zinc-400"}`}>{left || (isEachKnown ? "Every size has its own cost." : `You sell it for ${formatMoney(product.price)}.`)}</p>
          </div>
          <CostField label={`What ${product.name} costs you`} value={textOf("", product.cost)} may={may} placeholder={isEachKnown ? "Not needed" : "Cost of one"} onChange={(text) => onType("", text, product.cost)} />
          {product.sizes.length > 1 ? <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="-ml-2 -mt-2 inline-flex min-h-11 items-center justify-self-start rounded-lg px-2 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline sm:-mt-4">{isOpen ? "Close the sizes" : "Do sizes cost different amounts?"}</button> : null}
        </div>
      </div>
      {isOpen ? (
        <ul className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 sm:ml-16">
          {product.sizes.map((size) => (
            <li key={size.variantId} className="flex items-center gap-3 p-3 sm:px-4">
              <span className="min-w-0 flex-1 break-words text-sm font-semibold text-zinc-200">{size.title}</span>
              <div className="w-32 shrink-0 sm:w-40"><CostField label={`What ${product.name}, ${size.title}, costs you`} value={textOf(size.variantId, size.cost)} may={may} placeholder={cost === null ? "Cost of one" : String(cost)} onChange={(text) => onType(size.variantId, text, size.cost)} /></div>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function CostField({ label, value, may, placeholder, onChange }: { label: string; value: string; may: boolean; placeholder: string; onChange: (text: string) => void }) {
  const id = useId();
  const { formatMoney, symbol } = useMoney();
  if (!may) return <p className="text-sm font-semibold leading-6 text-strong">{value ? formatMoney(Number(value)) : <span className="font-normal text-zinc-500">Not written down</span>}</p>;
  return (
    <div className="flex h-12 items-center rounded-xl border border-zinc-700 bg-zinc-900 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
      <label htmlFor={id} className="pl-3 text-sm text-zinc-500"><span aria-hidden="true">{symbol}</span><span className="sr-only">{label}</span></label>
      <input id={id} inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value.replace(/[^\d.]/g, ""))} className="h-full w-full min-w-0 bg-transparent px-2 text-base text-strong outline-none placeholder:text-sm placeholder:text-zinc-500" />
    </div>
  );
}
