import type { ReactNode } from "react";
import { Arrows } from "../../../components/Arrows";

type Part = { id: string; enabled: boolean };

type PartsEditorProps<Item extends Part> = {
  items: Item[];
  nameOf: (item: Item) => string;
  aboutOf?: (item: Item) => string | undefined;
  /** Always on the page, so it has no switch. */
  isRequired?: (item: Item) => boolean;
  onChange: (items: Item[]) => void;
  /** What can be changed about one part. It stays closed until somebody wants it. */
  children?: (item: Item, change: (next: Partial<Item>) => void) => ReactNode;
};

/** The parts of the page in their order: move one, switch it off, or open it to change its words. */
export function PartsEditor<Item extends Part>({ items, nameOf, aboutOf, isRequired, onChange, children }: PartsEditorProps<Item>) {
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };

  return (
    <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
      {items.map((item, index) => {
        const name = nameOf(item);
        const about = aboutOf?.(item);
        const change = (next: Partial<Item>) => onChange(items.map((other) => (other.id === item.id ? { ...other, ...next } : other)));
        const fields = item.enabled ? children?.(item, change) : null;
        return (
          <li key={item.id} className="p-3 sm:px-4">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className={`block break-words font-semibold leading-6 ${item.enabled ? "text-strong" : "text-zinc-400"}`}>{name}</span>
                {about ? <span className="block text-sm leading-6 text-zinc-400">{about}</span> : null}
              </span>
              <Arrows name={name} index={index} count={items.length} onMove={move} />
              {isRequired?.(item) ? (
                <span className="w-12 shrink-0 text-center text-sm text-zinc-400">Always</span>
              ) : (
                <label className="relative shrink-0 cursor-pointer py-2">
                  <input type="checkbox" role="switch" aria-label={`Show ${name}`} checked={item.enabled} onChange={(event) => change({ enabled: event.target.checked } as Partial<Item>)} className="peer sr-only" />
                  <span className={`block h-7 w-12 rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-zinc-950 ${item.enabled ? "bg-emerald-500" : "bg-zinc-700"}`}>
                    <span className={`block h-6 w-6 rounded-full bg-white transition ${item.enabled ? "translate-x-5" : ""}`} />
                  </span>
                </label>
              )}
            </div>
            {fields ? (
              <details className="group/part">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 [&::-webkit-details-marker]:hidden"><span className="sr-only">{name}: </span><span className="group-open/part:hidden">Change</span><span className="hidden group-open/part:inline">Close</span></summary>
                <div className="space-y-4 pb-2 pt-1">{fields}</div>
              </details>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
