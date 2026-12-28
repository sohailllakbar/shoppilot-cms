import { ExternalLink, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { getApiErrorMessage } from "../lib/api";
import { RowButton } from "./simpleForm";

// What every list in the admin is made of. A page adds only its own rows.

export const primaryButton = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

/** The whole page: its width, and the same space around it everywhere. Narrow is for a page of settings, which reads badly on a wide line. */
export const ListPage = ({ children, isNarrow = false }: { children: ReactNode; isNarrow?: boolean }) => <div className={`mx-auto w-full space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-28 ${isNarrow ? "max-w-4xl" : "max-w-[1280px]"}`}>{children}</div>;

/** What went wrong, above everything else on the page. */
export const Problem = ({ children }: { children: ReactNode }) => <p role="alert" className="rounded-2xl border border-red-900/60 bg-red-950/40 p-4 text-sm font-semibold leading-6 text-red-300">{children}</p>;

type PageHeadProps = { title: string; children: ReactNode; action?: ReactNode; back?: readonly [label: string, href: string]; store?: readonly [label: string, href: string] };

/**
 * The name of the page, one line about it, and the one thing people come here to do. `back` leads to the
 * list this comes from, and `store` to the same thing in the store, in a new tab.
 */
export function PageHead({ title, children, action, back, store }: PageHeadProps) {
  return (
    <header>
      {back || store ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          {back ? <Link href={back[1]} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 transition hover:text-strong">← {back[0]}</Link> : <span />}
          {store ? <a href={store[1]} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">{store[0]} <ExternalLink aria-hidden="true" className="h-4 w-4" /></a> : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-semibold tracking-tight text-strong sm:text-4xl">{title}</h1>
          <div className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{children}</div>
        </div>
        {action ? <div className="shrink-0 [&>*]:w-full sm:[&>*]:w-auto">{action}</div> : null}
      </div>
    </header>
  );
}

export function Tabs<Value extends string>({ label, value, onChange, tabs }: { label: string; value: Value; onChange: (value: Value) => void; tabs: ReadonlyArray<readonly [value: Value, label: string, count?: number]> }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {tabs.map(([tab, name, count]) => (
        <button key={tab} type="button" aria-pressed={value === tab} onClick={() => onChange(tab)} className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 ${value === tab ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-strong"}`}>
          {name}{count === undefined ? null : <span className={`ml-2 ${value === tab ? "" : "text-zinc-500"}`}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Looks a moment after the last letter, so not every letter asks the store. */
export function SearchBox({ label, placeholder, start = "", onSearch }: { label: string; placeholder: string; /** What was already searched, for example from the address. */ start?: string; onSearch: (search: string) => void }) {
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
      <input type="search" value={text ?? start} placeholder={placeholder} onChange={(event) => setText(event.target.value)} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-12 pr-4 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

/** Grey rows where the list will be. */
export const Loading = () => <div role="status" aria-label="Loading" className="space-y-3">{[0, 1, 2, 3].map((row) => <div key={row} className="h-24 animate-pulse rounded-3xl bg-zinc-800/60" />)}</div>;

type ListStateProps = {
  error: unknown;
  problem: string;
  onRetry: () => void;
  isLoading: boolean;
  /** Another list was asked for, and the last one is still shown. Nobody may tap on it any more. */
  isChanging?: boolean;
  isEmpty: boolean;
  empty: ReactNode;
  children: ReactNode;
};

/** The list itself, or why there is none: it still loads, it could not load, or nothing is in it. */
export function ListState({ error, problem, onRetry, isLoading, isChanging = false, isEmpty, empty, children }: ListStateProps) {
  if (isLoading && error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-900/60 bg-red-950/40 p-5 text-sm text-red-200">
        {getApiErrorMessage(error, problem)}
        <RowButton onClick={onRetry}>Try again</RowButton>
      </div>
    );
  }
  if (isLoading) return <Loading />;
  return (
    <div aria-busy={isChanging} className={`transition-opacity ${isChanging ? "pointer-events-none opacity-50" : ""}`}>
      {isEmpty ? <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-14 text-center text-base leading-7 text-zinc-300">{empty}</div> : children}
    </div>
  );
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

/** The box that ticks one row. The space around it counts too, so a thumb finds it. */
export const Tick = ({ label, checked, onChange, className = "" }: { label: string; checked: boolean; onChange: (checked: boolean) => void; className?: string }) => (
  <label className={`-m-3 shrink-0 cursor-pointer p-3 ${className}`}>
    <input type="checkbox" aria-label={label} checked={checked} onChange={(event) => onChange(event.target.checked)} className="block h-5 w-5 cursor-pointer accent-emerald-500" />
  </label>
);

/** Ticks everything on this page. */
export const TickAll = ({ count, chosen, onChange }: { count: number; chosen: number; onChange: (all: boolean) => void }) => (
  <label className="flex min-h-12 cursor-pointer items-center gap-3">
    <input type="checkbox" checked={count > 0 && chosen === count} ref={(box) => { if (box) box.indeterminate = chosen > 0 && chosen < count; }} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 accent-emerald-500" />
    {count === 1 ? "Choose this one" : `Choose these ${count}`}
  </label>
);

/** What can be done with the rows that are ticked. It stays in reach at the bottom of the screen. */
export function ChosenBar({ text, onClear, panel, children }: { text: string; onClear: () => void; panel?: ReactNode; children: ReactNode }) {
  return (
    <div role="region" aria-label="Chosen" className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-700 bg-zinc-950/95 backdrop-blur lg:left-[304px]">
      <div className="mx-auto w-full max-w-[1280px] space-y-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        {panel}
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Choose none" onClick={onClear} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-strong"><X aria-hidden="true" className="h-5 w-5" /></button>
          <p role="status" className="shrink-0 text-sm font-semibold text-strong">{text}</p>
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
