import type { OldProduct } from "./oldShopFile";

export type Result = { product: OldProduct; state: "saved" | "here" | "failed"; notes: string[] };

const shown = 200;
const badges: Record<Result["state"], [label: string, colours: string]> = {
  saved: ["Moved", "bg-emerald-500/15 text-emerald-300"],
  here: ["Was here", "bg-zinc-800 text-zinc-400"],
  failed: ["Not moved", "bg-red-500/15 text-red-300"]
};

/** What needs the owner's eyes comes first: what did not come, then what is different here. */
export function ResultList({ results }: { results: Result[] }) {
  if (!results.length) return null;
  const weight = ({ state, notes }: Result) => (state === "failed" ? 0 : notes.length ? 1 : 2);
  const sorted = results.map((result, index) => ({ result, index })).sort((a, b) => weight(a.result) - weight(b.result) || a.index - b.index).map(({ result }) => result);
  return (
    <>
      <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
        {sorted.slice(0, shown).map(({ product, state, notes }) => (
          <li key={`${product.line} ${product.slug}`} className="flex items-start gap-3 py-3">
            <span className={`mt-0.5 w-20 shrink-0 rounded-md py-1 text-center text-xs font-semibold ${badges[state][1]}`}>{badges[state][0]}</span>
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold leading-6 text-strong">{product.name || `Row ${product.line}`}</p>
              {notes.map((note) => <p key={note} className={`break-words text-sm leading-6 ${state === "failed" ? "text-red-300" : "text-zinc-400"}`}>{note}</p>)}
            </div>
          </li>
        ))}
      </ul>
      {results.length > shown ? <p className="text-sm leading-6 text-zinc-400">These are the first {shown} of {results.length}. The file has all of them.</p> : null}
    </>
  );
}
