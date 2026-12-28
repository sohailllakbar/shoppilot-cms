import { ArrowDown, ArrowUp } from "lucide-react";

const button = "grid h-11 w-11 place-items-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30";

/** Moves one row up or down. */
export function Arrows({ name, index, count, isBusy = false, onMove }: { name: string; index: number; count: number; isBusy?: boolean; onMove: (from: number, to: number) => void }) {
  if (count < 2) return null;
  return (
    <span className="flex">
      <button type="button" disabled={isBusy || !index} aria-label={`Move ${name} up`} onClick={() => onMove(index, index - 1)} className={button}><ArrowUp aria-hidden="true" className="h-5 w-5" /></button>
      <button type="button" disabled={isBusy || index === count - 1} aria-label={`Move ${name} down`} onClick={() => onMove(index, index + 1)} className={button}><ArrowDown aria-hidden="true" className="h-5 w-5" /></button>
    </span>
  );
}
