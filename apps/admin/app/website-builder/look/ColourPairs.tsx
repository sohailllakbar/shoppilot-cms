import { say } from "@shoppilot/shared";
import type { StoreDress, StoreLook } from "@shoppilot/shared";

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const isPair = (dress: StoreDress, pair: { primary: string; secondary: string }) => same(dress.primaryColor ?? "", pair.primary) && same(dress.secondaryColor ?? "", pair.secondary);

/** The colours that suit a look, as large buttons. */
export function ColourPairs({ look, dress, onChoose }: { look: StoreLook; dress: StoreDress; onChoose: (colours: { primaryColor: string; secondaryColor: string }) => void }) {
  return (
    <div role="radiogroup" aria-label={say`Colours that suit ${look.name}`} className="grid gap-3 sm:grid-cols-3">
      {look.pairs.map((pair) => {
        const isChosen = isPair(dress, pair);
        return (
          <button key={pair.name} type="button" role="radio" aria-checked={isChosen} onClick={() => onChoose({ primaryColor: pair.primary, secondaryColor: pair.secondary })} className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 text-left text-sm font-semibold text-strong transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isChosen ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 hover:border-zinc-600"}`}>
            <span aria-hidden="true" className="flex shrink-0 -space-x-2">
              <span className="h-8 w-8 rounded-full border-2 border-zinc-600" style={{ background: pair.primary }} />
              <span className="h-8 w-8 rounded-full border-2 border-zinc-600" style={{ background: pair.secondary }} />
            </span>
            {pair.name}
          </button>
        );
      })}
    </div>
  );
}
