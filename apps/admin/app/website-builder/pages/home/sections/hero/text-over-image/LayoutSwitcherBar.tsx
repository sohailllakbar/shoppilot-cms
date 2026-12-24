"use client";

import { Check } from "lucide-react";
import type { ComponentType } from "react";

type LayoutOption<T extends string> = {
  value: T;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
};

/**
 * The five hero layouts, as a slim row. While Text Over Image is being edited
 * the full-size layout picker would push the editor off-screen, but switching
 * layout must stay one click away.
 */
export function LayoutSwitcherBar<T extends string>({ options, value, onChange }: { options: Array<LayoutOption<T>>; value: T; onChange: (value: T) => void }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
      <p className="px-2 pb-1.5 pt-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Hero layout</p>
      <div role="radiogroup" aria-label="Hero layout" className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-5">
        {options.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={`flex items-center gap-2.5 rounded-md border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${selected ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${selected ? "text-emerald-400" : "text-zinc-500"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-xs font-semibold ${selected ? "text-white" : "text-zinc-300"}`}>{option.title}</span>
                <span className="block truncate text-[11px] text-zinc-500">{option.text}</span>
              </span>
              {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
