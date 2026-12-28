"use client";

import { suggestFinder, type Finder } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage, FormSection, SaveBar } from "../../components/formParts";
import { Loading, primaryButton, Problem } from "../../components/listParts";
import { Area, Input, RowButton, Select, Toggle } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { storefrontUrl } from "../../lib/storefront";
import { useData } from "../../lib/useData";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { useStoreType } from "../../lib/useStoreType";
import { ListEditor } from "../pages/home/sections/ListEditor";
import { useSectionForm } from "../SaveBar";
import { emptyFinder, emptyQuestion, fitChoices, formFromFinder, problemOf, type Named, type ShopFacts } from "./finderForm";
import { QuestionFields } from "./QuestionFields";

const mostQuestions = 8;

export default function FinderPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <FormPage title="Find the right one" back={["Home page", "/website-builder"]} text="A few questions, as a good salesperson would ask them. Shoppers answer with a tap, and see only products that fit and are in stock.">
          <FinderEditor />
        </FormPage>
      </AdminLayout>
    </AuthGuard>
  );
}

function FinderEditor() {
  const toast = useAdminToast();
  const store = useStoreSettings();
  const type = useStoreType();
  const { formatMoney } = useMoney();
  const saved = useData<{ finder: Finder | null }>("/api/finder/edit");
  const filters = useData<{ filters: ShopFacts }>("/api/products/filters");
  const categories = useData<{ items: Named[] }>("/api/categories?page=1&limit=100&isActive=true");
  const { form, setForm, isDirty, isLoaded, open, markSaved } = useSectionForm<Finder>(emptyFinder);
  const [hasOne, setHasOne] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!saved.data || isLoaded) return;
    setHasOne(Boolean(saved.data.finder));
    open(saved.data.finder ? formFromFinder(saved.data.finder) : emptyFinder);
    // Only the first answer: a later one must not take away what somebody is typing.
  }, [saved.data, isLoaded, open]);

  const failed = [saved, filters, categories].find(({ error: cause, data }) => cause && !data);
  if (failed) return <Problem>{getApiErrorMessage(failed.error, "This could not load. Please try again.")} <RowButton onClick={() => void Promise.all([saved.mutate(), filters.mutate(), categories.mutate()])}>Try again</RowButton></Problem>;
  if (!isLoaded || !filters.data || !categories.data || !store) return <Loading />;

  const shop = filters.data.filters;
  const named = categories.data.items;
  const choices = fitChoices(shop, named);
  const change = (next: Partial<Finder>) => {
    setError("");
    setForm((current) => ({ ...current, ...next }));
  };

  const startReady = async () => {
    if (form.questions.length && !(await ask({ title: "Start again with ready-made questions?", text: "Your own questions here are replaced. Nothing changes in your store until you save.", yes: "Start again" }))) return;
    const ready = suggestFinder(type.id, { ...shop, categories: named }, formatMoney);
    change(ready);
    if (!ready.questions.length) setError("Your products do not say enough yet. Fill in a few details on your products first, or write your own questions.");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = problemOf(form);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    try {
      await apiFetch("/api/finder", { method: "PUT", body: JSON.stringify(form) });
      markSaved(form);
      setHasOne(true);
      toast.success(form.isActive ? "Saved. Your customers see it now." : "Saved. It is hidden from your customers.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  if (!hasOne && !form.questions.length) {
    return (
      <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-strong">Start in one minute</h2>
        <p className="mt-2 text-base leading-7 text-zinc-300">We have questions ready for your kind of shop. They use what you wrote about your own products, so every answer leads somewhere. You can change every word.</p>
        {error ? <p role="alert" className="mt-4 text-sm font-semibold leading-6 text-red-300">{error}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => void startReady()} className={primaryButton}>Use the ready-made questions</button>
          <RowButton onClick={() => change({ questions: [emptyQuestion] })}>Write my own</RowButton>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={(event) => void save(event)} noValidate className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 p-4 sm:p-5">
          <h2 className="text-lg font-semibold text-strong">Questions</h2>
          <RowButton onClick={() => void startReady()}>Ready-made questions</RowButton>
        </div>
        <ListEditor items={form.questions} most={mostQuestions} one="question" empty={emptyQuestion} onChange={(questions) => change({ questions })}>
          {(question, onChange) => <QuestionFields question={question} choices={choices} symbol={store.currencySymbol ?? ""} onChange={onChange} />}
        </ListEditor>
      </section>

      <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        <fieldset className="p-4 sm:p-6">
          <legend className="float-left mb-4 w-full text-lg font-semibold text-strong">What do they see at the end?</legend>
          <div className="clear-both grid gap-2 sm:grid-cols-2">
            {([["products", "The products that fit", "The best ones first, each with the reason."], ["routine", "A routine", "One product for each step, with one button for all."]] as const).map(([result, name, text]) => (
              <label key={result} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${form.result === result ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`}>
                <input type="radio" name="result" checked={form.result === result} onChange={() => change({ result, ...(result === "routine" && !form.steps.length ? { steps: named.slice(0, 4).map(({ _id, name: label }) => ({ label, category: _id })) } : {}) })} className="mt-1 h-4 w-4 shrink-0 accent-emerald-500" />
                <span><span className="block text-sm font-semibold text-strong">{name}</span><span className="mt-0.5 block text-sm leading-6 text-zinc-400">{text}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        {form.result === "routine" ? (
          <div className="border-t border-zinc-800">
            <ListEditor items={form.steps} most={8} one="step" empty={{ label: "", category: "" }} onChange={(steps) => change({ steps })}>
              {(step, onChange) => (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Name of the step" placeholder="Clean" value={step.label} onChange={(label) => onChange({ label })} />
                  <Select label="Products from" value={step.category} onChange={(category) => onChange({ category })} options={[["", "Choose a category"], ...named.map(({ _id, name }): [string, string] => [_id, name])]} />
                </div>
              )}
            </ListEditor>
          </div>
        ) : null}
      </section>

      <FormSection title="Words">
        <Input label="Title" value={form.title} onChange={(title) => change({ title: title.slice(0, 80) })} />
        <Area label="A sentence below it (optional)" value={form.text} onChange={(text) => change({ text: text.slice(0, 300) })} />
        <Toggle label="Show it in your store" checked={form.isActive} onChange={(isActive) => change({ isActive })} />
        <p className="text-sm leading-6 text-zinc-400">
          Shoppers find it below every list of products, and on a <a href={storefrontUrl("/finder")} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">page of its own</a>. You can also put it in <Link href="/navigation" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">your menu</Link>, or behind a button on the home page.
        </p>
      </FormSection>
      <SaveBar label="Save" isSaving={isSaving} isDirty={isDirty} error={error} />
    </form>
  );
}
