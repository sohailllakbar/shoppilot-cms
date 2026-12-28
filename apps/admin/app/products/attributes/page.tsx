"use client";

import type { FactKind } from "@shoppilot/shared";
import { useState, type FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { FormSection } from "../../components/formParts";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../../components/listParts";
import { Input, RowButton, Select } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { useData } from "../../lib/useData";
import { useStoreType } from "../../lib/useStoreType";
import { slugify } from "../productData";
import { asFact, hasList, kinds, questionsPath, savedType, type OwnQuestion, type OwnQuestions } from "./ownQuestions";

export default function OwnQuestionsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Questions />
      </AdminLayout>
    </AuthGuard>
  );
}

function Questions() {
  const toast = useAdminToast();
  const type = useStoreType();
  const mayChange = getStoredUser()?.staffTier !== "viewer";
  const { data, error, mutate } = useData<OwnQuestions>(questionsPath);
  /** Which one is open: its id, or "new". */
  const [open, setOpen] = useState("");
  const all = data?.items ?? [];
  const questions = all.filter(({ enabled }) => enabled);

  const remove = async (question: OwnQuestion) => {
    if (!(await ask({ title: `Stop asking “${question.name}”?`, text: "It is no longer asked when you add a product. Products that have an answer keep it.", yes: "Stop asking" }))) return;
    try {
      await apiFetch(`/api/product-attributes/definitions/${question._id}`, { method: "DELETE" });
      await mutate();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    }
  };
  const done = async () => {
    setOpen("");
    toast.success("Saved. It is asked on every product now.");
    await mutate();
  };

  return (
    <ListPage isNarrow>
      <PageHead title="Your own questions" back={["Products", "/products"]} action={mayChange && open !== "new" ? <button type="button" onClick={() => setOpen("new")} className={primaryButton}>Add a question</button> : null}>We ask them on every product, and your answers stand on its page. Shoppers can filter by most of them.</PageHead>

      {open === "new" ? <QuestionForm others={all} onDone={() => void done()} onCancel={() => setOpen("")} /> : null}

      <ListState error={error} problem="Your questions could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!questions.length} empty="You have no questions of your own yet. Most shops do not need any.">
        <ul className={listFrame}>
          {questions.map((question) => {
            const { kind, suggestions = [] } = asFact(question);
            return (
              <li key={question._id} className="p-4 sm:p-5">
                {open === question._id ? <QuestionForm question={question} others={all} onDone={() => void done()} onCancel={() => setOpen("")} /> : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 basis-60">
                      <p className="break-words font-semibold leading-6 text-strong">{question.name}</p>
                      <p className="break-words text-sm leading-6 text-zinc-400">{suggestions.length ? suggestions.join(", ") : kinds.find(([id]) => id === kind)?.[1]}</p>
                    </div>
                    {mayChange ? <div className="flex gap-2"><RowButton onClick={() => setOpen(question._id)}>Change</RowButton><RowButton danger onClick={() => void remove(question)}>Stop asking</RowButton></div> : null}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </ListState>

      <section className="px-1 text-sm leading-7 text-zinc-400">
        <h2 className="font-semibold text-zinc-300">We already ask this in your kind of shop</h2>
        <p className="mt-1">{type.facts.map(({ label }) => label).join(", ")}.</p>
      </section>
    </ListPage>
  );
}

function QuestionForm({ question, others, onDone, onCancel }: { question?: OwnQuestion; others: OwnQuestion[]; onDone: () => void; onCancel: () => void }) {
  const type = useStoreType();
  const start = question ? asFact(question) : null;
  const [name, setName] = useState(question?.name ?? "");
  const [kind, setKind] = useState<FactKind>(start?.kind ?? "text");
  const [answers, setAnswers] = useState((start?.suggestions ?? []).join(", "));
  const [hint, setHint] = useState(question?.description ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const label = name.trim();
    const same = (text: string) => text.trim().toLowerCase() === label.toLowerCase();
    if (label.length < 2) return setError("Write your question. One or two words are enough.");
    if (type.facts.some((fact) => same(fact.label)) || others.some((other) => other._id !== question?._id && other.enabled && same(other.name))) return setError(`“${label}” is already asked.`);
    const list = [...new Map(answers.split(",").map((answer) => answer.trim()).filter(Boolean).map((answer) => [answer.toLowerCase(), answer])).values()];
    if (hasList(kind) && !list.length) return setError("Write the answers to choose from, with commas between them.");
    // Asked before and stopped: it comes back, and the products that still have an answer are right again.
    const slug = question?.slug ?? (slugify(label).length > 1 ? slugify(label) : `question-${Date.now().toString(36)}`);
    const id = question?._id ?? others.find((other) => other.slug === slug)?._id;
    const body = { name: label, slug, description: hint.trim(), type: savedType[kind], choices: hasList(kind) ? list.map((answer, order) => ({ id: slugify(answer) || `answer-${order + 1}`, label: answer, value: answer, order, enabled: true })) : [], filterable: hasList(kind), enabled: true };
    setIsBusy(true);
    try {
      await apiFetch(`/api/product-attributes/definitions${id ? `/${id}` : ""}`, { method: id ? "PATCH" : "POST", body: JSON.stringify(body) });
      onDone();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      setIsBusy(false);
    }
  };

  const fields = (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <Input label="Question" placeholder="For example: Heel height" value={name} onChange={(value) => { setName(value); setError(""); }} />
      <Select label="How do you answer it?" value={kind} onChange={(value) => setKind(value as FactKind)} options={kinds} />
      {hasList(kind) ? <Input label="Answers to choose from" hint="With commas between them. On a product you can still write another one." placeholder="Flat, Low, High" value={answers} onChange={(value) => { setAnswers(value); setError(""); }} /> : null}
      <Input label="A note for whoever fills it in (optional)" value={hint} onChange={setHint} />
      {error ? <p role="alert" className="text-sm font-semibold text-red-300">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isBusy} className={primaryButton}>{isBusy ? "Saving…" : "Save"}</button>
        <RowButton onClick={onCancel}>Cancel</RowButton>
      </div>
    </form>
  );
  return question ? fields : <FormSection title="A new question">{fields}</FormSection>;
}
