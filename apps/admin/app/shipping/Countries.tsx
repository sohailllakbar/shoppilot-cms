import { X } from "lucide-react";
import { Select } from "../components/simpleForm";
import { countryGroups } from "./countryGroups";

type CountriesProps = { value: string[]; onChange: (countries: string[]) => void; /** Those that can be chosen: not the shop's own, and not those of another area. */ free: string[]; onGroup: (name: string) => void };

/** Which other countries this price is for: one by one, or a whole group with one tap. */
export function Countries({ value, onChange, free, onGroup }: CountriesProps) {
  const left = free.filter((country) => !value.includes(country));
  const add = (countries: string[]) => onChange([...value, ...countries].sort((one, other) => one.localeCompare(other, "en")));
  const groups = [...countryGroups, ["Everywhere else", left] as [string, string[]]].map(([name, countries]): [string, string[]] => [name, countries.filter((country) => left.includes(country))]).filter(([, countries]) => countries.length > 1);

  return (
    <div className="space-y-3">
      <Select label="Countries" value="" onChange={(country) => country && add([country])} options={[["", left.length ? "Choose a country" : "No more countries"], ...left.map((country): [string, string] => [country, country])]} hint="Choose as many as you like, if delivery costs the same there. A country of another area is not in the list." />
      {groups.length ? (
        <div role="group" aria-label="Add a whole group" className="flex flex-wrap gap-2">
          {groups.map(([name, countries]) => (
            <button key={name} type="button" onClick={() => { add(countries); onGroup(name); }} className="min-h-11 rounded-xl border border-zinc-700 px-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">+ {name} ({countries.length})</button>
          ))}
        </div>
      ) : null}
      {value.length ? (
        <div className="rounded-2xl border border-zinc-800">
          <p className="flex min-h-11 items-center justify-between gap-3 px-4 text-sm font-semibold text-zinc-300">
            {value.length} {value.length === 1 ? "country" : "countries"}
            {value.length > 1 ? <button type="button" onClick={() => onChange([])} className="min-h-11 text-zinc-400 underline underline-offset-4 hover:text-strong">Take all out</button> : null}
          </p>
          <ul aria-label="Chosen countries" className="flex max-h-60 flex-wrap gap-2 overflow-y-auto border-t border-zinc-800 p-3">
            {value.map((country) => (
              <li key={country}>
                <button type="button" aria-label={`Take out ${country}`} onClick={() => onChange(value.filter((each) => each !== country))} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-zinc-900 px-3 text-sm text-zinc-200 transition hover:bg-zinc-800">
                  {country}
                  <X aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
