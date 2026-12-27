"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { AuthGuard } from "../../../components/AuthGuard";
import { RowButton } from "../../../components/simpleForm";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../../../lib/api";
import { useData } from "../../../lib/useData";
import { useLeaveWarning } from "../../../lib/useLeaveWarning";
import { DetailsStep } from "./DetailsStep";
import { DoneStep } from "./DoneStep";
import { LookStep } from "./LookStep";
import { TradeStep } from "./TradeStep";
import { bodyOf, emptyWish, problemsFrom, problemsOf, type Kits, type Opened, type Problems, type Wish } from "./wish";

const steps: Array<[short: string, question: string, help: string]> = [
  ["What it sells", "What does the shop sell?", "The shop gets the right look, words and questions for it, and is full of sample products from the first minute."],
  ["Look", "Which look suits it?", "Letters, colours, corners and the shape of photos. All of them work on a phone, and the owner can change the look at any time."],
  ["Name and owner", "Whose shop is it?", "Only the name, the address and the owner are needed. Everything else can wait."],
  ["Done", "", ""]
];
const nextClass = "min-h-12 flex-1 rounded-2xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none";

export default function OpenShopPage() {
  const { data, error: loadError, mutate } = useData<Kits>("/api/stores/kits");
  const [step, setStep] = useState(0);
  const [wish, setWish] = useState<Wish>(emptyWish);
  const [problems, setProblems] = useState<Problems>({});
  const [error, setError] = useState("");
  const [isOpening, setIsOpening] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLeaveWarning(!opened && Boolean(wish.name || wish.ownerEmail));
  const kit = data?.kits.find(({ type }) => type === wish.type);

  const goTo = (index: number) => {
    setStep(index);
    setError("");
    window.scrollTo({ top: 0 });
    // People who listen to the page hear the new question.
    window.requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  };
  const change = (changes: Partial<Wish>) => {
    setWish((current) => ({ ...current, ...changes }));
    setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
  };

  const openIt = async (event: FormEvent) => {
    event.preventDefault();
    const missing = problemsOf(wish);
    setProblems(missing);
    setError("");
    if (Object.keys(missing).length) return showFirstProblem();

    setIsOpening(true);
    try {
      const { data: result } = await apiFetch<Opened>("/api/stores/open", { method: "POST", body: JSON.stringify(bodyOf(wish)) });
      if (!result) throw new Error("The shop did not answer. Please look under Client stores before you try again.");
      setOpened(result);
      goTo(3);
    } catch (cause) {
      const found = cause instanceof ApiClientError ? problemsFrom(cause.errors) : {};
      setProblems(found);
      if (Object.keys(found).length) showFirstProblem();
      else setError(getApiErrorMessage(cause, "The shop could not be opened. Nothing was saved. Please try again."));
    } finally {
      setIsOpening(false);
    }
  };
  const showFirstProblem = () => window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('form [aria-invalid="true"]')?.focus());

  const [, question = "", help = ""] = steps[step] ?? [];
  const status = isOpening ? "We build the shop now. This takes a few seconds." : error || (Object.keys(problems).length ? "Please look at the fields with a red line." : "");

  return (
    <AuthGuard>
      <AdminLayout>
        <form noValidate onSubmit={(event) => void openIt(event)} className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <Link href="/platform/stores" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-white"><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Client stores</Link>
            <h1 className="mt-1 text-sm font-semibold text-emerald-400">Open a new shop</h1>
            <h2 ref={title} tabIndex={-1} className="font-admin-heading mt-1 break-words text-3xl font-semibold tracking-tight text-white outline-none sm:text-4xl">{opened ? `${opened.store.name} is ready` : question}</h2>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{opened ? "Look at it, and give the sign-in to its owner." : help}</p>
            <ol aria-label="Steps" className="mt-5 grid grid-cols-4 gap-2">
              {steps.map(([short], index) => {
                const isPast = index < step && !opened && !isOpening;
                const bar = <><span className={`block h-1.5 rounded-full transition ${index <= step ? "bg-emerald-500" : "bg-zinc-800"}`} /><span className={`sr-only text-sm font-semibold sm:not-sr-only sm:mt-2 sm:block ${index === step ? "text-white" : "text-zinc-500"}`}>{short}</span></>;
                return <li key={short} aria-current={index === step ? "step" : undefined}>{isPast ? <button type="button" aria-label={`Back to: ${short}`} onClick={() => goTo(index)} className="block w-full py-2 text-left hover:opacity-80">{bar}</button> : <div className="py-2">{bar}</div>}</li>;
              })}
            </ol>
          </header>

          {loadError && !data ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-red-900/60 bg-red-950/40 p-5 text-sm text-red-200">
              {getApiErrorMessage(loadError, "This could not load. Please try again.")}
              <RowButton onClick={() => void mutate()}>Try again</RowButton>
            </div>
          ) : !data ? (
            <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-4 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="aspect-[4/3] animate-pulse rounded-3xl bg-zinc-900" />)}</div>
          ) : opened ? (
            <DoneStep
              opened={opened}
              wish={wish}
              onAgain={() => {
                setOpened(null);
                setWish({ ...emptyWish, country: wish.country });
                goTo(0);
              }}
            />
          ) : step === 0 || !kit ? (
            <TradeStep
              kits={data.kits}
              chosen={wish.type}
              onChoose={(next) => {
                // The same kind again keeps the look that was chosen for it.
                if (next.type !== wish.type) change({ type: next.type, look: next.look, primaryColor: next.primaryColor, secondaryColor: next.secondaryColor });
                goTo(1);
              }}
            />
          ) : step === 1 ? (
            <LookStep kit={kit} wish={wish} onChange={change} />
          ) : (
            <DetailsStep kit={kit} countries={data.countries} wish={wish} problems={problems} onChange={change} onStep={goTo} />
          )}

          {step > 0 && !opened && kit ? (
            <section aria-label="Next" className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-3xl border border-zinc-700 bg-zinc-950 p-3 shadow-[0_-16px_40px_rgba(0,0,0,0.28)] sm:flex-row sm:items-center sm:p-4">
              <p role="status" className={`min-w-0 flex-1 px-1 text-sm leading-6 ${status && !isOpening ? "text-red-300" : "text-zinc-300"} ${status ? "" : "hidden sm:block"}`}>{status}</p>
              <div className="flex gap-2">
                <button type="button" disabled={isOpening} onClick={() => goTo(step - 1)} className="min-h-12 rounded-2xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Back</button>
                {step === 1 ? (
                  // A key of its own: React must not turn this button into the one that sends the form.
                  <button key="next" type="button" onClick={() => goTo(2)} className={nextClass}>Continue</button>
                ) : (
                  <button key="open" type="submit" disabled={isOpening} className={nextClass}>{isOpening ? "Opening…" : "Open the shop"}</button>
                )}
              </div>
            </section>
          ) : null}
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}
