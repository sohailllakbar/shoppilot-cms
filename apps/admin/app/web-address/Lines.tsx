import { useState } from "react";
import { lineText, type AddressLine } from "./addressText";

/** What to write at the company, one line in each box, because their forms ask for the same three things. */
export function Lines({ lines, bought, isNew }: { lines: AddressLine[]; bought: string; isNew: boolean }) {
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {lines.map((line) => {
          const { text, tone } = lineText(line);
          return (
            <li key={`${line.type} ${line.name} ${line.value}`} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[5rem_8rem_minmax(0,1fr)]">
                <Part name="Type" value={line.type} />
                <Part name="Name" value={line.name} isCopied />
                {line.value ? <Part name="Value" value={line.value} isCopied /> : <div><dt className="text-sm text-zinc-400">Value</dt><dd className="mt-0.5 text-sm leading-6 text-amber-300">Ask the person who runs this website for the number.</dd></div>}
              </dl>
              {isNew ? null : <p className={`mt-3 break-words border-t border-zinc-800 pt-3 text-sm font-semibold leading-6 ${tone}`}>{text}</p>}
            </li>
          );
        })}
      </ol>
      <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-400">
        <li>Some companies say “Host” for the name, and “Points to” or “Target” for the value.</li>
        {lines.some(({ name }) => name === "@") ? <li>They do not take <span className="font-semibold text-zinc-300">@</span>? Then leave the name empty, or write <span className="font-semibold text-zinc-300">{bought}</span>.</li> : null}
        <li>Leave all other lines as they are. Your emails may need them.</li>
      </ul>
    </div>
  );
}

function Part({ name, value, isCopied = false }: { name: string; value: string; isCopied?: boolean }) {
  const [said, setSaid] = useState("");
  const copy = () =>
    void navigator.clipboard.writeText(value).then(
      () => setSaid("Copied"),
      () => setSaid("Please select it")
    );
  return (
    <div className="min-w-0">
      <dt className="text-sm text-zinc-400">{name}</dt>
      <dd className="flex min-h-9 flex-wrap items-center gap-x-3">
        <span className="min-w-0 select-all break-all font-mono text-base font-semibold text-strong">{value}</span>
        {isCopied ? <button type="button" aria-label={`Copy ${value}`} onClick={copy} onBlur={() => setSaid("")} className="-my-1 min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"><span aria-live="polite">{said || "Copy"}</span></button> : null}
      </dd>
    </div>
  );
}
