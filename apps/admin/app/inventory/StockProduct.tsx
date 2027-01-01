import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SmallPhoto } from "../components/SmallPhoto";
import { writeDate } from "../lib/local";
import { useData } from "../lib/useData";
import { StockLine } from "./StockLine";
import type { ShelfProduct, Show, StockChanges } from "./types";

type StockProductProps = { product: ShelfProduct; show: Show; lowFrom: number; mayChange: boolean; onSaved: (variantId: string, stock: number, waiting: number) => void; onProblem: () => void };

const shownAtOnce = 6;
const smallLink = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-zinc-400 transition hover:text-strong";

export function StockProduct({ product, show, lowFrom, mayChange, onSaved, onProblem }: StockProductProps) {
  const [isWhole, setIsWhole] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  // The sizes this list is about, as they were when it opened: a size must not jump away while somebody types.
  const [wanted] = useState(() => product.lines.filter(({ stock }) => (show === "all" ? true : show === "out" ? stock <= 0 : stock > 0 && stock <= lowFrom)).map(({ variantId }) => variantId));
  const lines = isWhole ? product.lines : product.lines.filter(({ variantId }) => wanted.includes(variantId)).slice(0, shownAtOnce);
  const total = product.lines.reduce((sum, { stock }) => sum + stock, 0);

  return (
    <li className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] lg:gap-6">
      <div className="flex min-w-0 gap-3">
        <SmallPhoto src={product.image} className="h-20 w-16 rounded-xl" />
        <div className="min-w-0">
          <Link href={`/products/${product._id}`} className="flex min-h-11 items-center font-semibold leading-6 text-strong underline-offset-4 hover:underline"><span className="line-clamp-2 break-words">{product.name}</span></Link>
          <p className="text-sm leading-6 text-zinc-400">{product.lines.length > 1 ? `${total} pieces in ${product.lines.length} kinds` : product.sku}</p>
          {product.isActive ? null : <p className="text-sm leading-6 text-amber-300">Hidden in the store</p>}
          <button type="button" aria-expanded={hasChanges} onClick={() => setHasChanges((open) => !open)} className={smallLink}>Who changed it <ChevronDown aria-hidden="true" className={`h-4 w-4 transition ${hasChanges ? "rotate-180" : ""}`} /></button>
        </div>
      </div>
      <div className="min-w-0">
        <div className={`grid gap-x-8 gap-y-3 ${product.lines.length > 1 ? "sm:grid-cols-2 2xl:grid-cols-3" : "sm:max-w-xs lg:ml-auto"}`}>
          {lines.map((line) => <StockLine key={line.variantId} productId={product._id} productName={product.name} line={line} lowFrom={lowFrom} mayChange={mayChange} onSaved={(stock, waiting) => onSaved(line.variantId, stock, waiting)} onProblem={onProblem} />)}
        </div>
        {lines.length < product.lines.length ? <button type="button" onClick={() => setIsWhole(true)} className={smallLink}>Show all {product.lines.length} kinds</button> : null}
        {hasChanges ? <Changes productId={product._id} /> : null}
      </div>
    </li>
  );
}

const moment = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } as const;

function Changes({ productId }: { productId: string }) {
  const { data, error } = useData<StockChanges>(`/api/inventory/shelf/${productId}/changes`);
  return (
    <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-sm leading-6">
      {error ? <p role="alert" className="text-red-300">This list could not load. Please try again.</p> : !data ? <p role="status" className="text-zinc-400">Loading…</p> : data.changes.length ? (
        <ul className="space-y-1.5">
          {data.changes.map((change) => (
            <li key={change._id} className="flex flex-wrap justify-between gap-x-4 text-zinc-300">
              <span>{change.label ? `${change.label}: ` : ""}<strong className="font-semibold text-strong">{change.before} → {change.after}</strong></span>
              <span className="text-zinc-400">{change.who ? `${change.who}, ` : ""}{writeDate(change.at, moment)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-zinc-400">Nobody has changed a number here yet.</p>}
      <p className="mt-2 text-zinc-500">Orders also take pieces away. You find them under Orders.{data?.recordId ? <> <Link href={`/inventory/${data.recordId}`} className="font-semibold text-zinc-300 underline underline-offset-4 hover:text-strong">Supplier and shelf place</Link></> : null}</p>
    </div>
  );
}
