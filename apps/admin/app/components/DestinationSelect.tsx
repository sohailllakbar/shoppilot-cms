import { destinationKey, type DestinationGroup } from "../lib/destinations";

export const otherAddress = "other";

/** Everything a link can open, by name, so nobody has to know an address. `first` are choices before the lists. */
export function DestinationSelect({ value, onChange, groups, first }: { value: string; onChange: (value: string) => void; groups: DestinationGroup[]; first: Array<[value: string, label: string]> }) {
  const isListed = value === otherAddress || first.some(([key]) => key === value) || groups.some((group) => group.choices.some((choice) => destinationKey(choice) === value));
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">What it opens</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm">
        {first.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        <option value={otherAddress}>Another address, for example Instagram</option>
        {isListed ? null : <option value={value}>{value.slice(value.indexOf(":") + 1)} (not in your store)</option>}
        {groups.filter((group) => group.choices.length).map((group) => (
          <optgroup key={group.title} label={group.title}>
            {group.choices.map((choice) => <option key={choice.linkValue} value={destinationKey(choice)}>{choice.label}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
