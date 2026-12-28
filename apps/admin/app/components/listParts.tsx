import { Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { getApiErrorMessage } from "../lib/api";
import { RowButton } from "./simpleForm";

// What every list in the admin is made of. A page adds only its own rows.

export const primaryButton = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

/** The whole page: its width, and the same space around it everywhere. */
export const ListPage = ({ children }: { children: ReactNode }) => <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-28">{children}</div>;

/** The name of the page, one line about it, and the one thing people come here to do. */
export function PageHead({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
        <div className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{children}</div>
      </div>
      {action ? <div className="shrink-0 [&>*]:w-full sm:[&>*]:w-auto">{action}</div> : null}
    </header>
  );
}

export function Tabs<Value extends string>({ label, value, onChange, tabs }: { label: string; value: Value; onChange: (value: Value) => void; tabs: ReadonlyArray<readonly [value: Value, label: string, count?: number]> }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {tabs.map(([tab, name, count]) => (
        <button key={tab} type="button" aria-pressed={value === tab} onClick={() => onChange(tab)} className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 ${value === tab ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white"}`}>
          {name}{count === undefined ? null : <span className={`ml-2 ${value === tab ? "" : "text-zinc-500"}`}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Looks a moment after the last letter, so not every letter asks the store. */
export function SearchBox({ label, placeholder, onSearch }: { label: string; placeholder: string; onSearch: (search: string) => void }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (text === null) return;
    const wait = window.setTimeout(() => onSearch(text.trim()), 300);
    return () => window.clearTimeout(wait);
    // Only a new text starts a new search, not a new function from the page.
  }, [text]);

  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
      <input type="search" value={text ?? ""} placeholder={placeholder} onChange={(event) => setText(event.target.value)} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-12 pr-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

type ListStateProps = { error: unknown; problem: string; onRetry: () => void; isLoading: boolean; isEmpty: boolean; empty: ReactNode; children: ReactNode };

/** The list itself, or why there is none: it still loads, it could not load, or nothing is in it. */
export function ListState({ error, problem, onRetry, isLoading, isEmpty, empty, children }: ListStateProps) {
  if (isLoading && error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-900/60 bg-red-950/40 p-5 text-sm text-red-200">
        {getApiErrorMessage(error, problem)}
        <RowButton onClick={onRetry}>Try again</RowButton>
      </div>
    );
  }
  if (isLoading) return <div role="status" aria-label="Loading" className="space-y-3">{[0, 1, 2, 3].map((row) => <div key={row} className="h-24 animate-pulse rounded-3xl bg-zinc-900" />)}</div>;
  if (isEmpty) return <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-14 text-center text-base leading-7 text-zinc-300">{empty}</div>;
  return children;
}

/** The frame around the rows. */
export const listFrame = "divide-y divide-zinc-800 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950";

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  const go = (next: number) => {
    onChange(next);
    window.scrollTo({ top: 0 });
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <RowButton disabled={page <= 1} onClick={() => go(page - 1)}>Back</RowButton>
      <span className="text-sm text-zinc-400">Page {page} of {totalPages}</span>
      <RowButton disabled={page >= totalPages} onClick={() => go(page + 1)}>Next</RowButton>
    </nav>
  );
}
