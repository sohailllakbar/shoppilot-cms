import { levels, type Level } from "../lib/levels";

/** What somebody of the team may do. */
export function LevelChoice({ name, value, onChange }: { name: string; value: Level; onChange: (level: Level) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-zinc-300">What may they do?</legend>
      <div className="space-y-2">
        {levels.map((level) => (
          <label key={level.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${value === level.id ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`}>
            <input type="radio" name={name} value={level.id} checked={value === level.id} onChange={() => onChange(level.id)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-500" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-strong">{level.name}</span>
              <span className="mt-0.5 block text-sm leading-6 text-zinc-400">{level.text}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
