import { say } from "@shoppilot/shared";
import type { StoreDress, StoreLook } from "@shoppilot/shared";
import { LookPicture, type LookPhoto } from "./LookPicture";

/** A small piece of a store in this look, with the owner's own name and photos. */
export function LookCard({ look, dress, storeName, photos, isChosen, isWorn, tag = "", onChoose }: { look: StoreLook; dress: StoreDress; storeName: string; photos: LookPhoto[]; isChosen: boolean; isWorn: boolean; /** A word about this look, such as "Made for shoes". */ tag?: string; onChoose: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={[look.name, tag, say(look.about)].filter(Boolean).join(". ")}
      onClick={onChoose}
      className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${isChosen ? "border-emerald-500" : "border-zinc-800 hover:border-zinc-600"}`}
    >
      <LookPicture dress={dress} storeName={storeName} photos={photos} />
      <span className={`block w-full flex-1 border-t border-zinc-800 p-3 sm:p-4 ${isChosen ? "bg-emerald-500/10" : "bg-zinc-950"}`}>
        <span className="flex min-h-7 flex-wrap items-center justify-between gap-2">
          <span className="text-base font-semibold text-strong">{look.name}</span>
          {isChosen || isWorn ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isChosen ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-200"}`}>{isWorn ? "Now" : "Chosen"}</span> : null}
        </span>
        {tag ? <span className="mt-1 block text-sm font-semibold leading-6 text-emerald-300">{tag}</span> : null}
        <span className="mt-1 block text-sm leading-6 text-zinc-400">{say(look.about)}</span>
      </span>
    </button>
  );
}
