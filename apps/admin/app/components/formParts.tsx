import type { ReactNode } from "react";
import { PageHead } from "./listParts";

// What every page with a form is made of: one column, boxes with a title, and a Save button that stays in view.

/** The page around a form, with a way back to its list when it has one. */
export function FormPage({ title, back, text, children }: { title: string; back?: readonly [label: string, href: string]; text?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-36 pt-6 sm:px-6 sm:pt-8">
      <PageHead title={title} back={back}>{text}</PageHead>
      {children}
    </div>
  );
}

export function FormSection({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <h2 className="font-admin-heading text-lg font-semibold text-white">{title}</h2>
      {text ? <p className="mt-1 text-sm leading-6 text-zinc-400">{text}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** Closed until somebody wants it: what most owners never need. */
export function MoreSettings({ title = "More settings", hint = "You can leave these alone", children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <details className="group @container rounded-3xl border border-zinc-800 bg-zinc-950">
      <summary className="flex min-h-14 cursor-pointer items-center px-4 text-lg font-semibold text-white sm:px-6">{title}<span className="ml-3 text-sm font-normal text-zinc-400">{hint}</span></summary>
      <div className="grid gap-5 px-4 pb-6 sm:px-6 @lg:grid-cols-2">{children}</div>
    </details>
  );
}

/** Two fields side by side where the panel has the room, also when a preview stands beside it. */
export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="@container"><div className="grid items-start gap-5 p-4 @lg:grid-cols-2 sm:p-5">{children}</div></div>;
}

/** Fixed, not sticky: the page frame hides its overflow. The left edge leaves room for the menu. */
export function SaveBar({ label, isSaving, error, isDirty = false, children }: { label: string; isSaving: boolean; error?: string; /** Says "Not saved yet". */ isDirty?: boolean; children?: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 py-3 backdrop-blur lg:left-[304px]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {error ? <p role="alert" className="mb-3 text-sm font-semibold text-red-300">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 sm:flex-none">{isSaving ? "Saving…" : label}</button>
          {children}
          {isDirty ? <span className="text-sm text-amber-300">Not saved yet</span> : null}
        </div>
      </div>
    </div>
  );
}
