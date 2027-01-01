import { useId, type ReactNode } from "react";

// The large, plain controls used by the simple settings pages (delivery, tax).

export function RowButton({ children, onClick, disabled = false, danger = false }: { children: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${danger ? "border-red-900/70 text-red-400 hover:border-red-600 hover:text-strong" : "border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900"}`}>
      {children}
    </button>
  );
}

const controlClass = "w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm";

type InputProps = { label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; numeric?: boolean; type?: "text" | "password" | "email" | "tel"; autoComplete?: string; /** What is wrong with the answer. It takes the place of the hint. */ problem?: string; onBlur?: () => void; /** Answers to choose from. Another one can still be typed. */ list?: string[] };

export function Input({ label, hint, value, onChange, placeholder, numeric = false, type, autoComplete, problem, onBlur, list }: InputProps) {
  const listId = useId();
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type={type} autoComplete={list ? "off" : autoComplete} list={list?.length ? listId : undefined} aria-invalid={problem ? true : undefined} onBlur={onBlur} value={value} placeholder={placeholder} inputMode={numeric ? "decimal" : undefined} onChange={(event) => onChange(numeric ? event.target.value.replace(/[^\d.]/g, "") : event.target.value)} className={`h-12 ${controlClass} ${problem ? "!border-red-500" : ""}`} />
      {list?.length ? <datalist id={listId}>{list.map((each) => <option key={each} value={each} />)}</datalist> : null}
      {problem ? <span className="mt-1.5 block text-sm leading-6 text-red-300">{problem}</span> : hint ? <span className="mt-1.5 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

export function Area({ label, hint, value, onChange, placeholder, rows = 3 }: { label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea value={value} placeholder={placeholder} rows={rows} onChange={(event) => onChange(event.target.value)} className={`py-3 leading-6 ${controlClass}`} />
      {hint ? <span className="mt-1.5 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

/** `name` says more than the label, for people who listen to the page: which of the many switches this is. */
export function Toggle({ label, name, checked, onChange }: { label: string; name?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-zinc-200">
      <span>{label}</span>
      <span className="relative">
        <input type="checkbox" role="switch" aria-label={name} checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span className={`block h-7 w-12 rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-zinc-950 ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
          <span className={`block h-6 w-6 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
        </span>
      </span>
    </label>
  );
}

export function Select({ label, hint, value, onChange, options, problem }: { label: string; hint?: string; value: string; onChange: (value: string) => void; options: Array<[value: string, label: string]>; /** It takes the place of the hint. */ problem?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select value={value} aria-invalid={problem ? true : undefined} onChange={(event) => onChange(event.target.value)} className={`h-12 ${controlClass} ${problem ? "!border-red-500" : ""}`}>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
      {problem ? <span className="mt-1.5 block text-sm leading-6 text-red-300">{problem}</span> : hint ? <span className="mt-1.5 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

/** A day, without a time. */
export function DateInput({ label, value, min, onChange }: { label: string; value: string; min?: string; onChange: (value: string) => void }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type="date" value={value} min={min || undefined} onChange={(event) => onChange(event.target.value)} className={`h-12 ${controlClass}`} />
    </label>
  );
}

export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <span className="flex h-12 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500">
        <input type="color" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="h-full w-14 cursor-pointer border-0 bg-transparent p-1.5" />
        <span className="self-center pr-3 text-sm uppercase text-zinc-400">{value}</span>
      </span>
    </label>
  );
}
