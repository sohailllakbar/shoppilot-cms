"use client";

import { ArrowLeft, Save } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { ask } from "../components/AskWindow";
import { OfferWarning } from "../components/OfferWarning";
import { discardQuestion, leaveQuestion, useLeaveWarning } from "../lib/useLeaveWarning";

/** The form of one website section, and whether it still matches what is saved. */
export function useSectionForm<T extends object>(empty: T) {
  const [form, setForm] = useState<T>(empty);
  // Null until the section has loaded. Saving before that could make a second copy of it.
  const [saved, setSaved] = useState<T | null>(null);
  const isDirty = saved !== null && JSON.stringify(form) !== JSON.stringify(saved);
  useLeaveWarning(isDirty);

  return {
    form,
    setForm,
    isDirty,
    isLoaded: saved !== null,
    /** Shows a section that was loaded. */
    open: (next: T) => {
      setForm(next);
      setSaved(next);
    },
    /** For a page that starts with an empty form once its lists have loaded. */
    markLoaded: () => setSaved((current) => current ?? empty),
    /** The form itself is left alone, so what was typed while saving is not lost. */
    markSaved: setSaved,
    discard: async () => {
      if (saved && (await ask(discardQuestion))) setForm(saved);
    },
    mayLeave: async () => !isDirty || ask(leaveQuestion)
  };
}

type SaveBarProps = {
  step: number;
  steps: number;
  onStep: (index: number) => void;
  /** For a page without a form. Inside a form, the button sends the form. */
  onSave?: () => void;
  isLoaded: boolean;
  isDirty: boolean;
  /** Nothing is saved yet, so the last step offers to save it as it is. */
  isNew: boolean;
  isSaving: boolean;
  /** Something else must finish first, such as a photo. */
  waitingFor?: string;
  saveLabel?: string;
  error: string;
  onDiscard: () => void;
  onRetry: () => void;
  /** The section's words, to check that the discounts in them are true. */
  words?: unknown;
  children?: ReactNode;
};

const secondaryClass = "min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300";
const primaryClass = "bg-emerald-500 text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400";

/** Stays at the bottom of the screen while the owner works. Place it last inside the form. */
export function SaveBar({ step, steps, onStep, onSave, isLoaded, isDirty, isNew, isSaving, waitingFor, saveLabel = "Save", error, onDiscard, onRetry, words, children }: SaveBarProps) {
  const barRef = useRef<HTMLElement>(null);
  const isLast = step === steps - 1;
  const showSave = isLoaded && (isDirty || (isNew && isLast));

  const goTo = (index: number) => {
    onStep(index);
    // The next step begins at its top, also when the owner had scrolled down in this one.
    const area = barRef.current?.parentElement;
    if (area && area.getBoundingClientRect().top < 90) window.scrollTo({ top: area.getBoundingClientRect().top + window.scrollY - 96 });
  };

  const [title, text] = !isLoaded
    ? [error || "Loading…", ""]
    : error
      ? [error, ""]
      : isDirty
        ? ["Not saved yet", "Shoppers see your changes after you save."]
        : steps === 1
          ? [isNew ? "Not saved yet" : "Everything is saved", ""]
          : [`Step ${step + 1} of ${steps}`, isNew ? "" : "Everything is saved."];

  return (
    <section ref={barRef} aria-label="Save" className={`sticky bottom-3 z-20 flex flex-col gap-2 rounded-3xl border p-3 shadow-[0_-12px_32px_rgba(0,0,0,0.14)] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:p-4 ${error ? "border-red-500/60" : isDirty ? "border-amber-500/50" : "border-zinc-700"} bg-zinc-950`}>
      {words ? <div className="sm:w-full"><OfferWarning content={words} className="rounded-xl border px-3 py-2 text-xs leading-5" /></div> : null}
      <div className="flex min-w-0 items-center justify-between gap-3 px-1 sm:block sm:flex-[1_1_10rem] sm:px-0">
        <div role="status" className="min-w-0">
          <p className={`text-sm font-semibold ${error ? "text-red-300" : isDirty ? "text-amber-200" : "text-strong"}`}>{title}</p>
          {text ? <p className="mt-0.5 hidden text-xs leading-5 text-zinc-400 sm:block">{text}</p> : null}
        </div>
        {isDirty ? <button type="button" disabled={isSaving} onClick={onDiscard} className="shrink-0 py-1 text-xs font-semibold text-zinc-400 underline underline-offset-4 hover:text-strong">Remove changes</button> : null}
      </div>

      <div className="flex gap-2 sm:ml-auto">
        {children}
        {step > 0 ? <button type="button" aria-label="Previous step" onClick={() => goTo(step - 1)} className={`${secondaryClass} inline-flex shrink-0 items-center`}><ArrowLeft className="h-4 w-4" /></button> : null}
        {!isLoaded && error ? <button type="button" onClick={onRetry} className={`${secondaryClass} flex-1 sm:flex-none`}>Try again</button> : null}
        {isLast ? null : <button type="button" onClick={() => goTo(step + 1)} className={`flex-1 sm:flex-none ${showSave ? secondaryClass : `min-h-11 rounded-2xl px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${primaryClass}`}`}>Continue</button>}
        {showSave ? (
          <button type={onSave ? "button" : "submit"} onClick={onSave} disabled={isSaving || Boolean(waitingFor)} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:flex-none ${primaryClass}`}>
            <Save className="h-4 w-4" />
            {waitingFor ?? (isSaving ? "Saving…" : saveLabel)}
          </button>
        ) : null}
      </div>
    </section>
  );
}
