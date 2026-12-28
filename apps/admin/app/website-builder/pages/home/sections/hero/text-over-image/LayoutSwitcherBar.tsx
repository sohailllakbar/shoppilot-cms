"use client";

import type { ComponentType } from "react";

type LayoutOption<T extends string> = {
  value: T;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
};

/** The hero layouts, as a slim row above the builder. `live` is the one shoppers see now. */
export function LayoutSwitcherBar<T extends string>({ options, value, live, onChange }: { options: Array<LayoutOption<T>>; value: T; live?: T; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label="Hero layout" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {options.map(({ value: option, title, text, icon: Icon }) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={`flex min-h-16 min-w-0 flex-col items-start gap-x-3 gap-y-1 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:flex-row sm:items-center ${selected ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"}`}
          >
            <Icon className={`h-5 w-5 shrink-0 ${selected ? "text-emerald-400" : "text-zinc-400"}`} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-strong">{title}</span>
              <span className="hidden text-xs leading-5 text-zinc-400 sm:block">{text}</span>
              {option === live ? <span className="block text-xs font-semibold leading-5 text-emerald-400">In your store now</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
