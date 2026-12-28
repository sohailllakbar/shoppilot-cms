import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, Circle, X } from "lucide-react";
import type { OnboardingStatus } from "../analytics/types";

type OnboardingCardProps = { status: OnboardingStatus; onDismiss: () => void; dismissing: boolean; /** One line that opens, for a store that sells already: its orders matter more. */ isFolded?: boolean };

/** What a store still needs. It comes back by itself when something important breaks. */
export function OnboardingCard({ status, onDismiss, dismissing, isFolded = false }: OnboardingCardProps) {
  const open = status.steps.filter((step) => !step.done);
  const mustFix = open.filter((step) => step.required);
  // Once dismissed, only real problems bring the card back.
  const suggestions = status.dismissed ? [] : open.filter((step) => !step.required);
  const done = status.dismissed ? [] : status.steps.filter((step) => step.done);
  const progressPercent = Math.round((status.completedCount / status.totalCount) * 100);
  const things = mustFix.length === 1 ? "1 thing" : `${mustFix.length} things`;
  const hide = (
    <button
      type="button"
      onClick={onDismiss}
      disabled={dismissing}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <X className="h-4 w-4" />
      Hide this list
    </button>
  );

  if (isFolded) {
    return (
      <details className={`group rounded-3xl border bg-zinc-950 ${mustFix.length ? "border-amber-500/40" : "border-zinc-800"}`}>
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-3xl px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:px-5 [&::-webkit-details-marker]:hidden">
          {mustFix.length ? <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-400" /> : <Circle aria-hidden="true" className="h-5 w-5 shrink-0 text-zinc-500" />}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-6 text-strong">{mustFix.length ? `Fix ${things} in your store` : `${suggestions.length} ${suggestions.length === 1 ? "idea" : "ideas"} for your store`}</span>
            <span className="block truncate text-sm leading-6 text-zinc-400">{(mustFix.length ? mustFix : suggestions).map((step) => step.label).join(" · ")}</span>
          </span>
          <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180" />
        </summary>
        <div className="space-y-5 border-t border-zinc-800 p-4 sm:p-5">
          {mustFix.length ? <SetupStepList title="Fix these first" steps={mustFix} isNarrow /> : null}
          {suggestions.length ? <SetupStepList title="Good to have" steps={suggestions} isNarrow /> : null}
          {mustFix.length ? null : hide}
        </div>
      </details>
    );
  }

  return (
    <section aria-label="Setting up your store" className={`overflow-hidden rounded-3xl border bg-zinc-950 ${mustFix.length ? "border-amber-500/40" : "border-emerald-500/20"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight text-strong">
            {mustFix.length ? `Fix ${things} before you sell` : suggestions.length ? "Your store is ready to sell" : "You're all set up!"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            {status.completedCount} of {status.totalCount} steps done. This list updates by itself.
          </p>
        </div>
        {mustFix.length ? null : hide}
      </div>
      <div className="space-y-6 p-5">
        <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        {mustFix.length ? <SetupStepList title="Fix these first" steps={mustFix} /> : null}
        {suggestions.length ? <SetupStepList title="Good to have" steps={suggestions} /> : null}
        {done.length ? (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 transition hover:text-strong">Show {done.length} finished {done.length === 1 ? "step" : "steps"}</summary>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {done.map((step) => (
                <li key={step.id} className="flex items-center gap-2 text-sm leading-6 text-zinc-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  {step.label}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  );
}

function SetupStepList({ title, steps, isNarrow = false }: { title: string; steps: OnboardingStatus["steps"]; isNarrow?: boolean }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-300">{title}</h3>
      <ul className={`mt-3 grid gap-3 ${isNarrow ? "" : "md:grid-cols-2 2xl:grid-cols-3"}`}>
        {steps.map((step) => {
          const Icon = step.required ? AlertTriangle : Circle;
          return (
            <li key={step.id} className={`group relative flex items-start gap-3 rounded-2xl border p-4 ${step.required ? "border-amber-500/30 bg-amber-500/5" : "border-zinc-800 bg-zinc-900/60"} ${step.href ? "transition hover:border-zinc-500" : ""}`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${step.required ? "text-amber-400" : "text-zinc-500"}`} />
              <span className="min-w-0 flex-1">
                {step.href ? (
                  <Link href={step.href} className="block font-semibold leading-6 text-strong after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-emerald-400/60">{step.label}</Link>
                ) : (
                  <span className="block font-semibold leading-6 text-strong">{step.label}</span>
                )}
                <span className="mt-1 block break-words text-sm leading-6 text-zinc-400">{step.description}</span>
                {step.also ? <Link href={step.also.href} className="relative -mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-zinc-300 underline underline-offset-4 transition hover:text-strong">{step.also.label}</Link> : null}
              </span>
              {step.href ? <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500 transition group-hover:text-strong" /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
