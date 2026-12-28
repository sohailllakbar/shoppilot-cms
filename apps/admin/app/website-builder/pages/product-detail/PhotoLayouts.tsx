import type { ReactNode } from "react";
import type { MediaLayout } from "./productPageForm";

const box = "rounded-[3px] bg-current";

/** Each way to show the photos of a product, as a small drawing. */
const layouts: Array<{ id: MediaLayout; name: string; picture: ReactNode }> = [
  { id: "thumbs_left", name: "Small photos on the left", picture: <><span className="grid w-3 gap-1">{[0, 1, 2, 3].map((spot) => <span key={spot} className={`${box} opacity-50`} />)}</span><span className={`${box} w-11`} /></> },
  { id: "thumbs_bottom", name: "Small photos below", picture: <span className="grid w-12 grid-rows-[1fr_12px] gap-1"><span className={box} /><span className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map((spot) => <span key={spot} className={`${box} opacity-50`} />)}</span></span> },
  { id: "grid", name: "All photos, large", picture: <span className="grid w-14 grid-cols-2 gap-1">{[0, 1, 2, 3].map((spot) => <span key={spot} className={box} />)}</span> },
  { id: "clean", name: "One photo, with arrows", picture: <span className={`${box} w-12`} /> }
];

export function PhotoLayouts({ value, onChange }: { value: MediaLayout; onChange: (layout: MediaLayout) => void }) {
  return (
    <div role="radiogroup" aria-label="Photos on a computer" className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
      {layouts.map(({ id, name, picture }) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)} className={`flex min-w-0 flex-col items-center gap-3 rounded-2xl border-2 px-2 py-4 text-center text-sm font-semibold leading-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${value === id ? "border-emerald-500 bg-emerald-500/10 text-strong" : "border-zinc-800 text-zinc-300 hover:border-zinc-600"}`}>
          <span aria-hidden="true" className={`flex h-16 justify-center gap-1 ${value === id ? "text-emerald-400" : "text-zinc-500"}`}>{picture}</span>
          {name}
        </button>
      ))}
    </div>
  );
}
