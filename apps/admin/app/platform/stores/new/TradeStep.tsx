import { findStoreTypes, responsiveImage, storeType, storeTypes } from "@shoppilot/shared";
import { Check, Search } from "lucide-react";
import { useState } from "react";
import type { Kit } from "./wish";

/** What does the shop sell? Every kind brings its own look, words, questions and sample products. */
export function TradeStep({ kits, chosen, onChoose }: { kits: Kit[]; chosen: string; onChoose: (kit: Kit) => void }) {
  const [text, setText] = useState("");
  const fitting = findStoreTypes(text);
  const isLost = text.trim().length > 3 && !fitting.length;
  const best = isLost ? "other" : fitting[0]?.id;
  const order = (type: string) => {
    const place = fitting.findIndex(({ id }) => id === type);
    return place >= 0 ? place : isLost && type === "other" ? 0 : 20 + storeTypes.findIndex(({ id }) => id === type);
  };

  return (
    <div className="space-y-5">
      <label className="relative block max-w-xl">
        <span className="sr-only">Search for what the shop sells</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Candles, abayas, phone cases…" className="h-14 w-full rounded-2xl border border-zinc-700 bg-zinc-900 pl-12 pr-4 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
      </label>
      <p role="status" className="min-h-6 text-sm leading-6 text-zinc-400">
        {isLost ? "We have no special shop for this. “Anything else” fits every product, and you name the details yourself." : best && text.trim() ? `“${storeType(best).name}” fits best.` : "Type what it sells, or choose a picture."}
      </p>
      <div role="radiogroup" aria-label="What does the shop sell?" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {[...kits].sort((a, b) => order(a.type) - order(b.type)).map((kit) => {
          const { name, examples } = storeType(kit.type);
          const isChosen = kit.type === chosen;
          const isBest = Boolean(text.trim()) && kit.type === best;
          return (
            <button
              key={kit.type}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onChoose(kit)}
              className={`group flex min-w-0 flex-col overflow-hidden rounded-3xl border-2 bg-zinc-950 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${isChosen || isBest ? "border-emerald-500" : "border-zinc-800 hover:border-zinc-600"} ${text.trim() && fitting.length && order(kit.type) >= 20 ? "opacity-50" : ""}`}
            >
              <span className="relative block aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...responsiveImage(kit.photo, [320, 480, 640, 960], 640)} sizes="(min-width: 1024px) 420px, 50vw" alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
                {isChosen ? <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-zinc-950"><Check aria-hidden="true" className="h-5 w-5" /></span> : null}
              </span>
              <span className="block p-3 sm:p-4">
                <span className="block text-base font-semibold leading-6 text-strong sm:text-lg">{name}</span>
                <span className="mt-1 block text-sm leading-6 text-zinc-400">{examples}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
